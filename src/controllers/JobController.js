const { Job, JobReport, ActivityLog, User, Order } = require("../models");
const { success, error, paginate, getPage } = require("../helpers/response");
const { distanceInMeters } = require("../helpers/geoHelper");

const JOB_RADIUS_METERS = parseFloat(
  process.env.JOB_COMPLETION_RADIUS_METERS || "30",
);

// ── GET /api/jobs ──────────────────────────────────────────────────────────────
const index = async (req, res, next) => {
  try {
    const user = req.user;
    const where = { company_id: user.company_id };
    if (user.role === "employee") where.assigned_to = user.id;
    if (req.query.status) where.job_status = req.query.status;

    const page = getPage(req);
    const result = await paginate(
      Job,
      {
        where,
        include: [
          {
            model: User,
            as: "assignedEmployee",
            attributes: ["id", "name", "email"],
          },
          { model: JobReport, as: "report" },
        ],
        order: [["created_at", "DESC"]],
      },
      page,
      20,
    );

    return success(res, result);
  } catch (err) {
    next(err);
  }
};

// ── POST /api/jobs ─────────────────────────────────────────────────────────────
const store = async (req, res, next) => {
  try {
    const {
      company_name,
      company_address,
      gps_latitude,
      gps_longitude,
      job_description,
      assigned_to,
      deadline,
      priority,
    } = req.body;

    const errs = {};
    if (!company_name) errs.company_name = ["Required"];
    if (!company_address) errs.company_address = ["Required"];
    if (!job_description) errs.job_description = ["Required"];
    if (!assigned_to) errs.assigned_to = ["Required"];
    if (!deadline) errs.deadline = ["Required"];
    if (new Date(deadline) < new Date(new Date().toDateString()))
      errs.deadline = ["Must be today or later"];
    if (gps_latitude !== undefined && (gps_latitude < -90 || gps_latitude > 90))
      errs.gps_latitude = ["Between -90 and 90"];
    if (
      gps_longitude !== undefined &&
      (gps_longitude < -180 || gps_longitude > 180)
    )
      errs.gps_longitude = ["Between -180 and 180"];
    if (priority && !["low", "medium", "high", "urgent"].includes(priority))
      errs.priority = ["Invalid"];
    if (Object.keys(errs).length)
      return error(res, "Validation failed", 422, errs);

    // Verify assignee exists
    const assignee = await User.findOne({ where: { id: assigned_to } });
    if (!assignee)
      return error(res, "Validation failed", 422, {
        assigned_to: ["User not found"],
      });

    const job = await Job.create({
      company_id: req.user.company_id,
      assigned_to,
      created_by: req.user.id,
      company_name,
      company_address,
      gps_latitude: gps_latitude || null,
      gps_longitude: gps_longitude || null,
      job_description,
      deadline,
      priority: priority || "medium",
    });

    await ActivityLog.create({
      company_id: req.user.company_id,
      user_id: req.user.id,
      action: "job_created",
      entity_type: "job",
      entity_id: job.id,
      ip_address: req.ip,
    });

    const jobOut = await Job.findByPk(job.id, {
      include: [
        { model: User, as: "assignedEmployee", attributes: ["id", "name"] },
      ],
    });

    return success(res, jobOut, "Job created successfully", 201);
  } catch (err) {
    next(err);
  }
};

// ── GET /api/jobs/:id ──────────────────────────────────────────────────────────
const show = async (req, res, next) => {
  try {
    const job = await Job.findOne({
      where: { id: req.params.id, company_id: req.user.company_id },
      include: [
        {
          model: User,
          as: "assignedEmployee",
          attributes: ["id", "name", "email", "phone"],
        },
        { model: User, as: "creator", attributes: ["id", "name"] },
        { model: JobReport, as: "report" },
        { model: Order, as: "orders" },
      ],
    });
    if (!job) return error(res, "Job not found", 404);
    return success(res, job);
  } catch (err) {
    next(err);
  }
};

// ── PUT /api/jobs/:id ──────────────────────────────────────────────────────────
const update = async (req, res, next) => {
  try {
    const job = await Job.findOne({
      where: { id: req.params.id, company_id: req.user.company_id },
    });
    if (!job) return error(res, "Job not found", 404);

    const allowed = [
      "company_name",
      "company_address",
      "gps_latitude",
      "gps_longitude",
      "job_description",
      "assigned_to",
      "deadline",
      "priority",
      "job_status",
    ];
    const updateData = {};
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) updateData[k] = req.body[k];
    });
    await job.update(updateData);
    return success(res, job, "Job updated");
  } catch (err) {
    next(err);
  }
};

// ── POST /api/jobs/complete ────────────────────────────────────────────────────
const complete = async (req, res, next) => {
  try {
    const {
      job_id,
      latitude,
      longitude,
      remarks,
      concerned_person_name,
      concerned_person_number,
      owner_mobile_number,
    } = req.body;

    const errs = {};
    if (!job_id) errs.job_id = ["Required"];
    if (latitude === undefined) errs.latitude = ["Required"];
    if (longitude === undefined) errs.longitude = ["Required"];
    if (Object.keys(errs).length)
      return error(res, "Validation failed", 422, errs);

    const user = req.user;
    const job = await Job.findOne({
      where: { id: job_id, company_id: user.company_id },
    });
    if (!job) return error(res, "Job not found", 404);
    if (job.assigned_to !== user.id)
      return error(res, "This job is not assigned to you", 403);
    if (job.job_status === "completed")
      return error(res, "Job is already completed", 400);

    // Check distance if job has GPS
    let completionDistanceM = null;
    if (job.gps_latitude && job.gps_longitude) {
      completionDistanceM = distanceInMeters(
        parseFloat(job.gps_latitude),
        parseFloat(job.gps_longitude),
        parseFloat(latitude),
        parseFloat(longitude),
      );
      if (completionDistanceM > JOB_RADIUS_METERS) {
        return error(
          res,
          `You must be within ${JOB_RADIUS_METERS}m of the job location to mark it complete. Current distance: ${Math.round(completionDistanceM)}m`,
          400,
        );
      }
    }

    const photoPath = req.file
      ? req.file.path
          .replace(/\\/g, "/")
          .replace(process.env.STORAGE_PATH || "./storage/app/public", "")
          .replace(/^\//, "")
      : null;

    await job.update({ job_status: "completed" });

    const report = await JobReport.create({
      job_id: job.id,
      user_id: user.id,
      company_id: user.company_id,
      remarks,
      concerned_person_name,
      concerned_person_number,
      owner_mobile_number,
      completion_photo: photoPath,
      completion_latitude: latitude,
      completion_longitude: longitude,
      completion_distance_m: completionDistanceM,
    });

    return success(res, { job, report }, "Job completed successfully");
  } catch (err) {
    next(err);
  }
};

module.exports = { index, store, show, update, complete };
