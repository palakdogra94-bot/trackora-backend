const { Leave, User } = require("../models");
const { success, error, paginate, getPage } = require("../helpers/response");
const { Op } = require("sequelize");

// ── GET /api/leaves ────────────────────────────────────────────────────────────
const index = async (req, res, next) => {
  try {
    const user = req.user;
    const where = { company_id: user.company_id };
    if (user.role === "employee") where.user_id = user.id;
    if (req.query.status) where.status = req.query.status;

    const page = getPage(req);
    const result = await paginate(
      Leave,
      {
        where,
        include: [
          { model: User, as: "user", attributes: ["id", "name", "email"] },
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

// ── POST /api/leaves ───────────────────────────────────────────────────────────
const apply = async (req, res, next) => {
  try {
    const { leave_type, from_date, to_date, reason } = req.body;
    const errs = {};
    if (!leave_type) errs.leave_type = ["Required"];
    if (!from_date) errs.from_date = ["Required"];
    if (!to_date) errs.to_date = ["Required"];
    if (!reason) errs.reason = ["Required"];
    if (
      !errs.from_date &&
      !errs.to_date &&
      new Date(from_date) > new Date(to_date)
    ) {
      errs.to_date = ["Must be on or after from_date"];
    }
    if (Object.keys(errs).length)
      return error(res, "Validation failed", 422, errs);

    const msPerDay = 1000 * 60 * 60 * 24;
    const total_days =
      Math.round((new Date(to_date) - new Date(from_date)) / msPerDay) + 1;

    // Check for overlapping approved/pending leaves
    const conflict = await Leave.findOne({
      where: {
        user_id: req.user.id,
        status: { [Op.in]: ["pending", "approved"] },
        [Op.or]: [
          { from_date: { [Op.between]: [from_date, to_date] } },
          { to_date: { [Op.between]: [from_date, to_date] } },
          {
            from_date: { [Op.lte]: from_date },
            to_date: { [Op.gte]: to_date },
          },
        ],
      },
    });
    if (conflict)
      return error(
        res,
        "You already have a leave request overlapping these dates",
        400,
      );

    const leave = await Leave.create({
      company_id: req.user.company_id,
      user_id: req.user.id,
      leave_type,
      from_date,
      to_date,
      total_days,
      reason,
      status: "pending",
    });

    return success(res, leave, "Leave application submitted", 201);
  } catch (err) {
    next(err);
  }
};

// ── PUT /api/leaves/:id/approve ────────────────────────────────────────────────
const approve = async (req, res, next) => {
  try {
    const { status, rejection_reason } = req.body;
    if (!["approved", "rejected"].includes(status)) {
      return error(res, "Status must be approved or rejected", 422);
    }

    const leave = await Leave.findOne({
      where: { id: req.params.id, company_id: req.user.company_id },
    });
    if (!leave) return error(res, "Leave not found", 404);
    if (leave.status !== "pending")
      return error(res, "Leave already processed", 400);

    await leave.update({
      status,
      approved_by: req.user.id,
      approved_at: new Date(),
      rejection_reason: status === "rejected" ? rejection_reason : null,
    });

    return success(res, leave, `Leave ${status}`);
  } catch (err) {
    next(err);
  }
};

module.exports = { index, apply, approve };
