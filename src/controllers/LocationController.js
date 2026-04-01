const { Op } = require("sequelize");
const { Attendance, Location, BatteryLog, User } = require("../models");
const { success, error } = require("../helpers/response");
const {
  distanceInMeters,
  speedKmh,
  totalRouteDistanceKm,
} = require("../helpers/geoHelper");

const STOP_RADIUS = parseFloat(
  process.env.STOP_DETECTION_RADIUS_METERS || "20",
);
const STOP_MINUTES = parseInt(process.env.STOP_DETECTION_TIME_MINUTES || "5");
const SUSPICIOUS_SPEED = parseFloat(process.env.SUSPICIOUS_SPEED_KMH || "150");
const LOW_BATTERY = parseInt(process.env.LOW_BATTERY_THRESHOLD || "15");

// ── POST /api/location/update ──────────────────────────────────────────────────
const update = async (req, res, next) => {
  try {
    const {
      latitude,
      longitude,
      accuracy,
      battery_percentage,
      network_status,
      gps_enabled,
      is_mock_location,
      recorded_at,
    } = req.body;

    const errs = {};
    if (latitude === undefined) errs.latitude = ["Required"];
    if (longitude === undefined) errs.longitude = ["Required"];
    if (parseFloat(latitude) < -90 || parseFloat(latitude) > 90)
      errs.latitude = ["Between -90 and 90"];
    if (parseFloat(longitude) < -180 || parseFloat(longitude) > 180)
      errs.longitude = ["Between -180 and 180"];
    if (Object.keys(errs).length)
      return error(res, "Validation failed", 422, errs);

    const user = req.user;
    const today = new Date().toISOString().split("T")[0];

    const attendance = await Attendance.findOne({
      where: { user_id: user.id, date: today, punch_out_time: null },
    });
    if (!attendance)
      return error(
        res,
        "Not punched in. Location tracking only works between punch-in and punch-out.",
        400,
      );

    // Detect suspicious speed
    const lastLocation = await Location.findOne({
      where: { attendance_id: attendance.id },
      order: [["recorded_at", "DESC"]],
    });

    let speedKmhVal = 0;
    let isSuspiciousSpeed = false;

    if (lastLocation) {
      const timeDiff = Math.floor(
        (new Date() - new Date(lastLocation.recorded_at)) / 1000,
      );
      if (timeDiff > 0) {
        speedKmhVal = speedKmh(
          parseFloat(lastLocation.latitude),
          parseFloat(lastLocation.longitude),
          parseFloat(latitude),
          parseFloat(longitude),
          timeDiff,
        );
        isSuspiciousSpeed = speedKmhVal > SUSPICIOUS_SPEED;
      }
    }

    // Detect stop
    let isStop = false;
    let stopDuration = null;

    if (lastLocation) {
      const dist = distanceInMeters(
        parseFloat(lastLocation.latitude),
        parseFloat(lastLocation.longitude),
        parseFloat(latitude),
        parseFloat(longitude),
      );

      if (dist <= STOP_RADIUS) {
        const thirtyMinsAgo = new Date(Date.now() - 30 * 60 * 1000);
        const recentLocs = await Location.findAll({
          where: {
            attendance_id: attendance.id,
            recorded_at: { [Op.gte]: thirtyMinsAgo },
          },
          order: [["recorded_at", "ASC"]],
        });

        let stoppedSince = null;
        for (let i = recentLocs.length - 1; i >= 0; i--) {
          const d = distanceInMeters(
            parseFloat(recentLocs[i].latitude),
            parseFloat(recentLocs[i].longitude),
            parseFloat(latitude),
            parseFloat(longitude),
          );
          if (d <= STOP_RADIUS) stoppedSince = recentLocs[i].recorded_at;
          else break;
        }

        if (stoppedSince) {
          const minutesStopped = Math.floor(
            (new Date() - new Date(stoppedSince)) / 60000,
          );
          if (minutesStopped >= STOP_MINUTES) {
            isStop = true;
            stopDuration = minutesStopped;
          }
        }
      }
    }

    const location = await Location.create({
      user_id: user.id,
      company_id: user.company_id,
      attendance_id: attendance.id,
      latitude,
      longitude,
      accuracy: accuracy || null,
      battery_percentage: battery_percentage || null,
      network_status: network_status || null,
      gps_enabled: gps_enabled !== undefined ? Boolean(gps_enabled) : true,
      is_stop: isStop,
      stop_duration_minutes: stopDuration,
      is_mock_location: Boolean(is_mock_location),
      speed_kmh: parseFloat(speedKmhVal.toFixed(2)),
      is_suspicious_speed: isSuspiciousSpeed,
      synced_from_cache: false,
      recorded_at: recorded_at ? new Date(recorded_at) : new Date(),
    });

    if (battery_percentage !== undefined) {
      await BatteryLog.create({
        user_id: user.id,
        company_id: user.company_id,
        battery_percentage,
        is_low: battery_percentage < LOW_BATTERY,
        recorded_at: new Date(),
      });
    }

    const alerts = [];
    if (is_mock_location) alerts.push("mock_gps_detected");
    if (isSuspiciousSpeed) alerts.push("suspicious_speed");
    if (battery_percentage && battery_percentage < LOW_BATTERY)
      alerts.push("low_battery");
    if (gps_enabled === false) alerts.push("gps_disabled");

    return success(res, { location, alerts }, "Location updated", 201);
  } catch (err) {
    next(err);
  }
};

// ── POST /api/location/batch-sync ─────────────────────────────────────────────
const batchSync = async (req, res, next) => {
  try {
    const { locations } = req.body;
    if (!Array.isArray(locations) || locations.length === 0)
      return error(res, "Validation failed", 422, {
        locations: ["Required array"],
      });
    if (locations.length > 100)
      return error(res, "Validation failed", 422, {
        locations: ["Max 100 locations per batch"],
      });

    const user = req.user;
    let synced = 0;

    for (const loc of locations) {
      if (!loc.latitude || !loc.longitude || !loc.recorded_at) continue;
      const recordedDate = new Date(loc.recorded_at)
        .toISOString()
        .split("T")[0];
      const attendance = await Attendance.findOne({
        where: { user_id: user.id, date: recordedDate },
      });
      if (!attendance) continue;

      await Location.create({
        user_id: user.id,
        company_id: user.company_id,
        attendance_id: attendance.id,
        latitude: loc.latitude,
        longitude: loc.longitude,
        accuracy: loc.accuracy || null,
        battery_percentage: loc.battery_percentage || null,
        network_status: loc.network_status || "offline",
        gps_enabled:
          loc.gps_enabled !== undefined ? Boolean(loc.gps_enabled) : true,
        synced_from_cache: true,
        recorded_at: new Date(loc.recorded_at),
      });
      synced++;
    }

    return success(res, { synced_count: synced }, `Synced ${synced} locations`);
  } catch (err) {
    next(err);
  }
};

// ── GET /api/location/live  OR  /api/locations/live ───────────────────────────
const liveLocations = async (req, res, next) => {
  try {
    const today = new Date().toISOString().split("T")[0];
    const activeAttendances = await Attendance.findAll({
      where: { company_id: req.user.company_id, date: today, status: "active" },
      include: [
        {
          model: User,
          as: "user",
          attributes: ["id", "name", "email", "phone"],
        },
      ],
    });

    const employees = await Promise.all(
      activeAttendances.map(async (att) => {
        const lastLocation = await Location.findOne({
          where: { attendance_id: att.id },
          order: [["recorded_at", "DESC"]],
        });
        return {
          user: att.user,
          attendance_id: att.id,
          punch_in_time: att.punch_in_time,
          last_location: lastLocation,
        };
      }),
    );

    return success(res, employees);
  } catch (err) {
    next(err);
  }
};

// ── GET /api/location/route/:userId/:date  OR  /api/locations/route?user_id=&date= ──
const route = async (req, res, next) => {
  try {
    const userId = parseInt(req.params.userId || req.query.user_id || "0");
    const date = req.params.date || req.query.date || "";
    if (!userId || !date)
      return error(res, "user_id and date are required", 422);

    const user = req.user;
    if (user.role === "employee" && user.id !== userId)
      return error(res, "Unauthorized", 403);

    const attendance = await Attendance.findOne({
      where: { user_id: userId, company_id: user.company_id, date },
    });
    if (!attendance)
      return error(res, "No attendance found for this date", 404);

    const points = await Location.findAll({
      where: { attendance_id: attendance.id },
      order: [["recorded_at", "ASC"]],
    });

    const stops = points.filter((p) => p.is_stop);
    const totalDistance = totalRouteDistanceKm(points.map((p) => p.toJSON()));

    return success(res, {
      attendance,
      points,
      stops,
      total_points: points.length,
      total_distance_km: totalDistance,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { update, batchSync, liveLocations, route };
