const { Expense, User } = require("../models");
const { success, error, paginate, getPage } = require("../helpers/response");

// ── GET /api/expenses ──────────────────────────────────────────────────────────
const index = async (req, res, next) => {
  try {
    const user = req.user;
    const where = { company_id: user.company_id };
    if (user.role === "employee") where.user_id = user.id;
    if (req.query.status) where.status = req.query.status;

    const page = getPage(req);
    const result = await paginate(
      Expense,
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

// ── POST /api/expenses ─────────────────────────────────────────────────────────
const store = async (req, res, next) => {
  try {
    const { amount, expense_type, description, expense_date } = req.body;
    const errs = {};
    if (amount === undefined) errs.amount = ["Required"];
    if (!expense_type) errs.expense_type = ["Required"];
    if (!description) errs.description = ["Required"];
    if (!expense_date) errs.expense_date = ["Required"];
    if (Object.keys(errs).length)
      return error(res, "Validation failed", 422, errs);

    const receiptPath = req.file
      ? req.file.path
          .replace(/\\/g, "/")
          .replace(process.env.STORAGE_PATH || "./storage/app/public", "")
          .replace(/^\//, "")
      : null;

    const expense = await Expense.create({
      company_id: req.user.company_id,
      user_id: req.user.id,
      amount: parseFloat(amount),
      expense_type,
      description,
      expense_date,
      receipt_image: receiptPath,
      status: "pending",
    });

    return success(res, expense, "Expense submitted", 201);
  } catch (err) {
    next(err);
  }
};

// ── PUT /api/expenses/:id/approve ─────────────────────────────────────────────
const approve = async (req, res, next) => {
  try {
    const { status, rejection_reason } = req.body;
    if (!["approved", "rejected"].includes(status)) {
      return error(res, "Status must be approved or rejected", 422);
    }

    const expense = await Expense.findOne({
      where: { id: req.params.id, company_id: req.user.company_id },
    });
    if (!expense) return error(res, "Expense not found", 404);
    if (expense.status !== "pending")
      return error(res, "Expense already processed", 400);

    await expense.update({
      status,
      approved_by: req.user.id,
      approved_at: new Date(),
      rejection_reason: status === "rejected" ? rejection_reason : null,
    });

    return success(res, expense, `Expense ${status}`);
  } catch (err) {
    next(err);
  }
};

module.exports = { index, store, approve };
