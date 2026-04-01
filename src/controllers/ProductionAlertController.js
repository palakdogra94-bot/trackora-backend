const { ProductionAlert, User, Inventory } = require("../models");
const { success, error, paginate, getPage } = require("../helpers/response");

// ── GET /api/production-alerts ─────────────────────────────────────────────────
const index = async (req, res, next) => {
  try {
    const where = { company_id: req.user.company_id };
    if (req.query.status) where.status = req.query.status;

    const page = getPage(req);
    const result = await paginate(
      ProductionAlert,
      {
        where,
        include: [
          { model: User, as: "creator", attributes: ["id", "name", "email"] },
          {
            model: Inventory,
            as: "inventory",
            attributes: ["id", "product_name"],
          },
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

// ── POST /api/production-alerts ────────────────────────────────────────────────
const store = async (req, res, next) => {
  try {
    const {
      inventory_id,
      product_name,
      required_quantity,
      current_stock,
      employee_note,
    } = req.body;
    const errs = {};
    if (!inventory_id) errs.inventory_id = ["Required"];
    if (!product_name) errs.product_name = ["Required"];
    if (required_quantity === undefined) errs.required_quantity = ["Required"];
    if (current_stock === undefined) errs.current_stock = ["Required"];
    if (Object.keys(errs).length)
      return error(res, "Validation failed", 422, errs);

    // Verify inventory item belongs to company
    const inv = await Inventory.findOne({
      where: { id: inventory_id, company_id: req.user.company_id },
    });
    if (!inv) return error(res, "Inventory item not found", 404);

    const alert = await ProductionAlert.create({
      company_id: req.user.company_id,
      created_by: req.user.id,
      inventory_id,
      product_name,
      required_quantity: parseInt(required_quantity),
      current_stock: parseInt(current_stock),
      employee_note: employee_note || null,
      status: "pending",
    });

    return success(res, alert, "Alert created", 201);
  } catch (err) {
    next(err);
  }
};

// ── PUT /api/production-alerts/:id/acknowledge ─────────────────────────────────
const acknowledge = async (req, res, next) => {
  try {
    const alert = await ProductionAlert.findOne({
      where: { id: req.params.id, company_id: req.user.company_id },
    });
    if (!alert) return error(res, "Alert not found", 404);
    if (alert.status !== "pending")
      return error(res, "Alert is not pending", 400);

    await alert.update({
      status: "acknowledged",
      acknowledged_by: req.user.id,
      acknowledged_at: new Date(),
    });
    return success(res, alert, "Alert acknowledged");
  } catch (err) {
    next(err);
  }
};

// ── PUT /api/production-alerts/:id/resolve ─────────────────────────────────────
const resolve = async (req, res, next) => {
  try {
    const { resolution_notes } = req.body;
    const alert = await ProductionAlert.findOne({
      where: { id: req.params.id, company_id: req.user.company_id },
    });
    if (!alert) return error(res, "Alert not found", 404);
    if (alert.status === "resolved")
      return error(res, "Alert already resolved", 400);

    await alert.update({
      status: "resolved",
      resolved_by: req.user.id,
      resolved_at: new Date(),
      resolution_notes: resolution_notes || null,
    });
    return success(res, alert, "Alert resolved");
  } catch (err) {
    next(err);
  }
};

module.exports = { index, store, acknowledge, resolve };
