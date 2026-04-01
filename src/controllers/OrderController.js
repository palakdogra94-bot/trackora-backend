const {
  Order,
  OrderItem,
  Inventory,
  Job,
  User,
  sequelize,
} = require("../models");
const { success, error, paginate, getPage } = require("../helpers/response");
const { Op } = require("sequelize");

// ── GET /api/orders ────────────────────────────────────────────────────────────
const index = async (req, res, next) => {
  try {
    const user = req.user;
    const where = { company_id: user.company_id };
    if (user.role === "employee") where.created_by = user.id;
    if (req.query.status) where.status = req.query.status;
    if (req.query.job_id) where.job_id = req.query.job_id;

    const page = getPage(req);
    const result = await paginate(
      Order,
      {
        where,
        include: [
          { model: OrderItem, as: "items" },
          { model: User, as: "creator", attributes: ["id", "name", "email"] },
          {
            model: Job,
            as: "job",
            attributes: ["id", "company_name", "job_status"],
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

// ── POST /api/orders ───────────────────────────────────────────────────────────
const store = async (req, res, next) => {
  try {
    const { job_id, customer_name, items, notes } = req.body;

    const errs = {};
    if (!job_id) errs.job_id = ["Required"];
    if (!customer_name) errs.customer_name = ["Required"];
    if (!Array.isArray(items) || items.length === 0)
      errs.items = ["At least one item required"];
    if (Object.keys(errs).length)
      return error(res, "Validation failed", 422, errs);

    // Verify job belongs to company
    const job = await Job.findOne({
      where: { id: job_id, company_id: req.user.company_id },
    });
    if (!job) return error(res, "Job not found", 404);

    const warnings = [];
    // Check inventory stock for items that reference an inventory product
    for (const item of items) {
      if (!item.inventory_id) continue;
      const inv = await Inventory.findOne({
        where: { id: item.inventory_id, company_id: req.user.company_id },
      });
      if (!inv) {
        warnings.push(`Inventory item ${item.inventory_id} not found`);
        continue;
      }
      if (inv.available_stock < (item.quantity || 1)) {
        warnings.push(
          `Insufficient stock for "${inv.product_name}" (available: ${inv.available_stock}, requested: ${item.quantity || 1})`,
        );
      }
    }

    const t = await sequelize.transaction();
    try {
      const order = await Order.create(
        {
          company_id: req.user.company_id,
          job_id,
          created_by: req.user.id,
          customer_name,
          notes: notes || null,
          status: "pending",
        },
        { transaction: t },
      );

      const orderItems = items.map((i) => ({
        order_id: order.id,
        inventory_id: i.inventory_id || null,
        product_name: i.product_name,
        quantity: i.quantity || 1,
        price: parseFloat(i.price || 0),
        total: parseFloat(i.price || 0) * (i.quantity || 1),
      }));
      await OrderItem.bulkCreate(orderItems, { transaction: t });

      await t.commit();

      const orderOut = await Order.findByPk(order.id, {
        include: [{ model: OrderItem, as: "items" }],
      });

      return success(
        res,
        { order: orderOut, warnings },
        "Order created successfully",
        201,
      );
    } catch (err2) {
      await t.rollback();
      throw err2;
    }
  } catch (err) {
    next(err);
  }
};

// ── PUT /api/orders/:id/approve ────────────────────────────────────────────────
const approve = async (req, res, next) => {
  try {
    const { status, rejection_reason } = req.body;
    if (!["approved", "rejected"].includes(status)) {
      return error(res, "Status must be approved or rejected", 422);
    }

    const order = await Order.findOne({
      where: { id: req.params.id, company_id: req.user.company_id },
    });
    if (!order) return error(res, "Order not found", 404);
    if (order.status !== "pending")
      return error(res, "Order already processed", 400);

    await order.update({
      status,
      approved_by: req.user.id,
      approved_at: new Date(),
      rejection_reason: status === "rejected" ? rejection_reason : null,
    });

    return success(res, order, `Order ${status}`);
  } catch (err) {
    next(err);
  }
};

module.exports = { index, store, approve };
