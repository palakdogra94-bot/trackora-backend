const { Inventory } = require("../models");
const { success, error, paginate, getPage } = require("../helpers/response");
const { lowStockMail } = require("../services/mailer");
const { Op } = require("sequelize");

// ── GET /api/inventory ─────────────────────────────────────────────────────────
const index = async (req, res, next) => {
  try {
    const where = { company_id: req.user.company_id, is_active: true };
    if (req.query.search)
      where.product_name = { [Op.like]: `%${req.query.search}%` };

    const page = getPage(req);
    const result = await paginate(
      Inventory,
      { where, order: [["product_name", "ASC"]] },
      page,
      50,
    );
    return success(res, result);
  } catch (err) {
    next(err);
  }
};

// ── POST /api/inventory ────────────────────────────────────────────────────────
const store = async (req, res, next) => {
  try {
    const {
      product_name,
      sku,
      unit,
      unit_price,
      available_stock,
      minimum_stock_level,
    } = req.body;
    const errs = {};
    if (!product_name) errs.product_name = ["Required"];
    if (unit_price === undefined) errs.unit_price = ["Required"];
    if (available_stock === undefined) errs.available_stock = ["Required"];
    if (Object.keys(errs).length)
      return error(res, "Validation failed", 422, errs);

    const item = await Inventory.create({
      company_id: req.user.company_id,
      product_name,
      sku: sku || null,
      unit: unit || "pcs",
      unit_price: parseFloat(unit_price),
      available_stock: parseInt(available_stock),
      minimum_stock_level:
        minimum_stock_level !== undefined ? parseInt(minimum_stock_level) : 0,
    });

    if (
      item.minimum_stock_level > 0 &&
      item.available_stock <= item.minimum_stock_level
    ) {
      try {
        await lowStockMail([item]);
      } catch (_) {}
    }

    return success(res, item, "Inventory item created", 201);
  } catch (err) {
    next(err);
  }
};

// ── PUT /api/inventory/:id ─────────────────────────────────────────────────────
const update = async (req, res, next) => {
  try {
    const item = await Inventory.findOne({
      where: { id: req.params.id, company_id: req.user.company_id },
    });
    if (!item) return error(res, "Item not found", 404);

    const allowed = [
      "product_name",
      "sku",
      "unit",
      "unit_price",
      "available_stock",
      "minimum_stock_level",
    ];
    const updateData = {};
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) updateData[k] = req.body[k];
    });
    await item.update(updateData);

    if (
      item.minimum_stock_level > 0 &&
      item.available_stock <= item.minimum_stock_level
    ) {
      try {
        await lowStockMail([item]);
      } catch (_) {}
    }

    return success(res, item, "Inventory item updated");
  } catch (err) {
    next(err);
  }
};

// ── DELETE /api/inventory/:id ──────────────────────────────────────────────────
const destroy = async (req, res, next) => {
  try {
    const item = await Inventory.findOne({
      where: { id: req.params.id, company_id: req.user.company_id },
    });
    if (!item) return error(res, "Item not found", 404);
    await item.update({ is_active: false });
    return success(res, null, "Inventory item deleted");
  } catch (err) {
    next(err);
  }
};

// ── GET /api/inventory/low-stock ───────────────────────────────────────────────
const lowStock = async (req, res, next) => {
  try {
    const { sequelize: db } = require("../models");
    const items = await Inventory.findAll({
      where: {
        company_id: req.user.company_id,
        is_active: true,
        available_stock: { [Op.lte]: db.literal("minimum_stock_level") },
      },
      order: [["available_stock", "ASC"]],
    });
    return success(res, items);
  } catch (err) {
    next(err);
  }
};

module.exports = { index, store, update, destroy, lowStock };
