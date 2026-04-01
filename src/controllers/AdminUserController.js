const bcrypt = require("bcryptjs");
const { User } = require("../models");
const { success, error, paginate, getPage } = require("../helpers/response");

// ── GET /api/employees ─────────────────────────────────────────────────────────
const employees = async (req, res, next) => {
  try {
    const users = await User.findAll({
      where: {
        company_id: req.user.company_id,
        role: ["employee", "staff"],
        is_active: true,
      },
      attributes: ["id", "name", "email", "phone", "role"],
      order: [["name", "ASC"]],
    });
    return success(res, users);
  } catch (err) {
    next(err);
  }
};

// ── GET /api/admin-users ───────────────────────────────────────────────────────
const index = async (req, res, next) => {
  try {
    const users = await User.findAll({
      where: {
        company_id: req.user.company_id,
        role: ["admin", "super_admin"],
      },
      attributes: [
        "id",
        "name",
        "email",
        "phone",
        "role",
        "is_active",
        "created_at",
        "deleted_at",
      ],
      paranoid: false,
      order: [["created_at", "DESC"]],
    });
    return success(res, users);
  } catch (err) {
    next(err);
  }
};

// ── POST /api/admin-users ──────────────────────────────────────────────────────
const store = async (req, res, next) => {
  try {
    const { name, email, phone, password, password_confirmation, role } =
      req.body;
    const errs = {};
    if (!name) errs.name = ["Required"];
    if (!email) errs.email = ["Required"];
    if (!password) errs.password = ["Required"];
    if (password && password.length < 8) errs.password = ["Min 8 characters"];
    if (password !== password_confirmation)
      errs.password = ["Passwords do not match"];
    if (!["admin", "super_admin"].includes(role))
      errs.role = ["Must be admin or super_admin"];
    if (Object.keys(errs).length)
      return error(res, "Validation failed", 422, errs);

    const exists = await User.findOne({ where: { email } });
    if (exists)
      return error(res, "Validation failed", 422, {
        email: ["Email already taken."],
      });

    const hashed = await bcrypt.hash(password, 12);
    const user = await User.create({
      company_id: req.user.company_id,
      name,
      email,
      phone,
      password: hashed,
      role,
      is_active: true,
    });

    const out = user.toJSON();
    delete out.password;
    delete out.otp;
    return success(res, out, "Admin user created", 201);
  } catch (err) {
    next(err);
  }
};

// ── PUT /api/admin-users/:id ───────────────────────────────────────────────────
const update = async (req, res, next) => {
  try {
    const authUser = req.user;
    const user = await User.findOne({
      where: { id: req.params.id, company_id: authUser.company_id },
    });
    if (!user) return error(res, "User not found", 404);
    if (!["admin", "super_admin"].includes(user.role))
      return error(res, "User not found", 404);
    if (user.role === "super_admin" && user.id !== authUser.id)
      return error(res, "You cannot modify another super admin account.", 403);

    const { name, phone, role, is_active, password, password_confirmation } =
      req.body;
    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (phone !== undefined) updateData.phone = phone;
    if (role !== undefined) updateData.role = role;
    if (is_active !== undefined) updateData.is_active = is_active;
    if (password) {
      if (password.length < 8)
        return error(res, "Validation failed", 422, {
          password: ["Min 8 chars"],
        });
      if (password !== password_confirmation)
        return error(res, "Passwords do not match", 422);
      updateData.password = await bcrypt.hash(password, 12);
    }

    await user.update(updateData);
    const out = user.toJSON();
    delete out.password;
    delete out.otp;
    return success(res, out, "Admin user updated");
  } catch (err) {
    next(err);
  }
};

// ── DELETE /api/admin-users/:id ────────────────────────────────────────────────
const destroy = async (req, res, next) => {
  try {
    const authUser = req.user;
    const user = await User.findOne({
      where: { id: req.params.id, company_id: authUser.company_id },
    });
    if (!user) return error(res, "User not found", 404);
    if (user.id === authUser.id)
      return error(res, "You cannot block/delete your own account.", 400);

    await user.update({ is_active: false });
    await user.destroy(); // soft-delete
    return success(res, null, "Admin user blocked and removed");
  } catch (err) {
    next(err);
  }
};

// ── POST /api/admin-users/:id/toggle-block ────────────────────────────────────
const toggleBlock = async (req, res, next) => {
  try {
    const authUser = req.user;
    const user = await User.findOne({
      where: { id: req.params.id, company_id: authUser.company_id },
    });
    if (!user) return error(res, "User not found", 404);
    if (user.id === authUser.id)
      return error(res, "You cannot block your own account.", 400);

    await user.update({ is_active: !user.is_active });
    const status = user.is_active ? "unblocked" : "blocked";
    const out = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      is_active: user.is_active,
    };
    return success(res, out, `Admin user ${status} successfully`);
  } catch (err) {
    next(err);
  }
};

module.exports = { employees, index, store, update, destroy, toggleBlock };
