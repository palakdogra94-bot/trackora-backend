const { User, ActivityLog } = require("../models");
const { success, error, paginate, getPage } = require("../helpers/response");
const bcrypt = require("bcryptjs");
const { Op } = require("sequelize");

const VALID_PERMISSIONS = [
  "punch_in_out",
  "view_jobs",
  "create_jobs",
  "complete_jobs",
  "view_orders",
  "create_orders",
  "view_inventory",
  "view_expenses",
  "create_expenses",
  "view_leaves",
  "apply_leaves",
  "view_production_alerts",
  "create_production_alerts",
  "view_reports",
];

// ── GET /api/staff ─────────────────────────────────────────────────────────────
const index = async (req, res, next) => {
  try {
    const where = { company_id: req.user.company_id };
    if (req.query.search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${req.query.search}%` } },
        { email: { [Op.like]: `%${req.query.search}%` } },
      ];
    }
    if (req.query.role) where.role = req.query.role;
    if (req.query.is_blocked !== undefined)
      where.is_blocked = req.query.is_blocked === "true";

    const page = getPage(req);
    const result = await paginate(
      User,
      {
        where,
        attributes: { exclude: ["password"] },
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

// ── POST /api/staff ────────────────────────────────────────────────────────────
const store = async (req, res, next) => {
  try {
    const { name, email, password, phone, role, permissions } = req.body;
    const errs = {};
    if (!name) errs.name = ["Required"];
    if (!email) errs.email = ["Required"];
    if (!password || password.length < 6) errs.password = ["Min 6 characters"];
    if (Object.keys(errs).length)
      return error(res, "Validation failed", 422, errs);

    const exists = await User.findOne({ where: { email } });
    if (exists)
      return error(res, "Validation failed", 422, { email: ["Already taken"] });

    const perms = Array.isArray(permissions)
      ? permissions.filter((p) => VALID_PERMISSIONS.includes(p))
      : [];

    const user = await User.create({
      company_id: req.user.company_id,
      name,
      email,
      password: await bcrypt.hash(password, 12),
      phone: phone || null,
      role: role || "employee",
      permissions: JSON.stringify(perms),
    });

    await ActivityLog.create({
      company_id: req.user.company_id,
      user_id: req.user.id,
      action: "staff_created",
      entity_type: "user",
      entity_id: user.id,
      ip_address: req.ip,
    });

    const { password: _, ...userOut } = user.toJSON();
    return success(res, userOut, "Staff member created", 201);
  } catch (err) {
    next(err);
  }
};

// ── PUT /api/staff/:id ─────────────────────────────────────────────────────────
const update = async (req, res, next) => {
  try {
    const staff = await User.findOne({
      where: { id: req.params.id, company_id: req.user.company_id },
    });
    if (!staff) return error(res, "Staff member not found", 404);

    const allowed = ["name", "phone", "role", "is_blocked"];
    const updateData = {};
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) updateData[k] = req.body[k];
    });
    if (req.body.password && req.body.password.length >= 6) {
      updateData.password = await bcrypt.hash(req.body.password, 12);
    }

    await staff.update(updateData);
    const { password: _, ...staffOut } = staff.toJSON();
    return success(res, staffOut, "Staff member updated");
  } catch (err) {
    next(err);
  }
};

// ── DELETE /api/staff/:id ──────────────────────────────────────────────────────
const destroy = async (req, res, next) => {
  try {
    const staff = await User.findOne({
      where: { id: req.params.id, company_id: req.user.company_id },
    });
    if (!staff) return error(res, "Staff member not found", 404);
    if (staff.id === req.user.id)
      return error(res, "Cannot delete yourself", 400);
    await staff.destroy();
    return success(res, null, "Staff member deleted");
  } catch (err) {
    next(err);
  }
};

// ── PUT /api/staff/:id/permissions ─────────────────────────────────────────────
const permissions = async (req, res, next) => {
  try {
    const staff = await User.findOne({
      where: { id: req.params.id, company_id: req.user.company_id },
    });
    if (!staff) return error(res, "Staff member not found", 404);

    const perms = Array.isArray(req.body.permissions)
      ? req.body.permissions.filter((p) => VALID_PERMISSIONS.includes(p))
      : [];

    await staff.update({ permissions: JSON.stringify(perms) });
    return success(
      res,
      { id: staff.id, permissions: perms },
      "Permissions updated",
    );
  } catch (err) {
    next(err);
  }
};

module.exports = {
  index,
  store,
  update,
  destroy,
  permissions,
  VALID_PERMISSIONS,
};
