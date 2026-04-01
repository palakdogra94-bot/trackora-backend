const path = require("path");
const { Attendance, Location, ActivityLog } = require("../models");
const { success, error, paginate, getPage } = require("../helpers/response");
const { totalRouteDistanceKm } = require("../helpers/geoHelper");
const { Op } = require("sequelize");

// ── POST /api/punch-in ─────────────────────────────────────────────────────────
const punchIn = async (req, res, next) => {
  try {
    const { latitude, longitude, battery_percentage, network_status } =
      req.body;
    const errs = {};
    if (latitude === undefined || latitude === "") errs.latitude = ["Required"];
    if (longitude === undefined || longitude === "")
      errs.longitude = ["Required"];
    if (!req.file) errs.selfie = ["Selfie image is required"];
    if (parseFloat(latitude) < -90 || parseFloat(latitude) > 90)
      errs.latitude = ["Must be between -90 and 90"];
    if (parseFloat(longitude) < -180 || parseFloat(longitude) > 180)
      errs.longitude = ["Must be between -180 and 180"];
    if (Object.keys(errs).length)
      return error(res, "Validation failed", 422, errs);

    const user = req.user;
    const today = new Date().toISOString().split("T")[0];

    const existing = await Attendance.findOne({
      where: { user_id: user.id, date: today, punch_out_time: null },
    });
    if (existing) return error(res, "You have already punched in today", 400);

    const selfie = req.file
      ? req.file.path
          .replace(/\\/g, "/")
          .replace(process.env.STORAGE_PATH || "./storage/app/public", "")
          .replace(/^\//, "")
      : null;

    const attendance = await Attendance.create({
      user_id: user.id,
      company_id: user.company_id,
      date: today,
      punch_in_time: new Date(),
      punch_in_latitude: latitude,
      punch_in_longitude: longitude,
      punch_in_selfie: selfie,
      punch_in_battery: battery_percentage || null,
      punch_in_network: network_status || null,
      status: "active",
    });

    await ActivityLog.create({
      company_id: user.company_id,
      user_id: user.id,
      action: "punch_in",
      entity_type: "attendance",
      entity_id: attendance.id,
      ip_address: req.ip,
    });

    return success(res, attendance, "Punched in successfully", 201);
  } catch (err) {
    next(err);
  }
};

// ── POST /api/punch-out ────────────────────────────────────────────────────────
const punchOut = async (req, res, next) => {
  try {
    const { latitude, longitude, battery_percentage, network_status } =
      req.body;
    const errs = {};
    if (latitude === undefined || latitude === "") errs.latitude = ["Required"];
    if (longitude === undefined || longitude === "")
      errs.longitude = ["Required"];
    if (Object.keys(errs).length)
      return error(res, "Validation failed", 422, errs);

    const user = req.user;
    const today = new Date().toISOString().split("T")[0];

    const attendance = await Attendance.findOne({
      where: { user_id: user.id, date: today, punch_out_time: null },
    });
    if (!attendance) return error(res, "You have not punched in today", 400);

    // Build selfie path if provided
    const selfie = req.file
      ? req.file.path
          .replace(/\\/g, "/")
          .replace(process.env.STORAGE_PATH || "./storage/app/public", "")
          .replace(/^\//, "")
      : null;

    // Calculate total distance
    const locs = await Location.findAll({
      where: { attendance_id: attendance.id },
      attributes: ["latitude", "longitude"],
      order: [["recorded_at", "ASC"]],
    });

    const totalDistanceKm = totalRouteDistanceKm(locs.map((l) => l.toJSON()));
    const totalStops = await Location.count({
      where: { attendance_id: attendance.id, is_stop: true },
    });
    const workingMinutes = Math.floor(
      (new Date() - new Date(attendance.punch_in_time)) / 60000,
    );

    await attendance.update({
      punch_out_time: new Date(),
      punch_out_latitude: latitude,
      punch_out_longitude: longitude,
      punch_out_selfie: selfie,
      punch_out_battery: battery_percentage || null,
      punch_out_network: network_status || null,
      total_distance_km: totalDistanceKm,
      total_stops: totalStops,
      working_minutes: workingMinutes,
      status: "completed",
    });

    return success(res, attendance, "Punched out successfully");
  } catch (err) {
    next(err);
  }
};

// ── GET /api/attendance/today ──────────────────────────────────────────────────
const today = async (req, res, next) => {
  try {
    const todayDate = new Date().toISOString().split("T")[0];
    const attendance = await Attendance.findOne({
      where: { user_id: req.user.id, date: todayDate },
    });
    return success(res, attendance);
  } catch (err) {
    next(err);
  }
};

// ── GET /api/attendance/history ────────────────────────────────────────────────
const history = async (req, res, next) => {
  try {
    const user = req.user;
    const where = { company_id: user.company_id };

    if (["employee"].includes(user.role)) {
      where.user_id = user.id;
    } else if (req.query.user_id) {
      where.user_id = req.query.user_id;
    }

    if (req.query.from)
      where.date = { ...where.date, [Op.gte]: req.query.from };
    if (req.query.to) where.date = { ...where.date, [Op.lte]: req.query.to };

    const { User } = require("../models");
    const page = getPage(req);
    const result = await paginate(
      Attendance,
      {
        where,
        include: [
          { model: User, as: "user", attributes: ["id", "name", "email"] },
        ],
        order: [["date", "DESC"]],
      },
      page,
      20,
    );

    return success(res, result);
  } catch (err) {
    next(err);
  }
};

module.exports = { punchIn, punchOut, today, history };
