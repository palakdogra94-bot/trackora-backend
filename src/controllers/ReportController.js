const {
  User,
  Attendance,
  Job,
  Order,
  Expense,
  Leave,
  ProductionAlert,
  Inventory,
  Location,
  sequelize,
} = require("../models");
const { success, error } = require("../helpers/response");
const { Op } = require("sequelize");

// ── GET /api/reports/daily ─────────────────────────────────────────────────────
// Returns a full report for a given date: attendance, route stops, jobs, orders, expenses
const daily = async (req, res, next) => {
  try {
    const date = req.query.date || new Date().toISOString().slice(0, 10);
    const companyId = req.user.company_id;

    const dayStart = `${date} 00:00:00`;
    const dayEnd = `${date} 23:59:59`;

    const [attendance, jobs, orders, expenses] = await Promise.all([
      Attendance.findAll({
        where: {
          company_id: companyId,
          punch_in_time: { [Op.between]: [dayStart, dayEnd] },
        },
        include: [
          { model: User, as: "user", attributes: ["id", "name", "email"] },
        ],
      }),
      Job.findAll({
        where: {
          company_id: companyId,
          created_at: { [Op.between]: [dayStart, dayEnd] },
        },
        include: [
          { model: User, as: "assignedEmployee", attributes: ["id", "name"] },
        ],
      }),
      Order.findAll({
        where: {
          company_id: companyId,
          created_at: { [Op.between]: [dayStart, dayEnd] },
        },
      }),
      Expense.findAll({
        where: {
          company_id: companyId,
          expense_date: date,
        },
        include: [{ model: User, as: "user", attributes: ["id", "name"] }],
      }),
    ]);

    return success(res, { date, attendance, jobs, orders, expenses });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/reports/dashboard ─────────────────────────────────────────────────
// Returns aggregate counts for today + recent activity for admin dashboard
const dashboard = async (req, res, next) => {
  try {
    const companyId = req.user.company_id;
    const today = new Date().toISOString().slice(0, 10);
    const dayStart = `${today} 00:00:00`;
    const dayEnd = `${today} 23:59:59`;

    const [
      totalEmployees,
      presentToday,
      activeJobs,
      pendingOrders,
      pendingLeaves,
      openAlerts,
      pendingExpenses,
      lowStockItems,
    ] = await Promise.all([
      User.count({
        where: { company_id: companyId, role: { [Op.ne]: "super_admin" } },
      }),
      Attendance.count({
        where: {
          company_id: companyId,
          punch_in_time: { [Op.between]: [dayStart, dayEnd] },
        },
      }),
      Job.count({
        where: {
          company_id: companyId,
          job_status: { [Op.in]: ["pending", "in_progress"] },
        },
      }),
      Order.count({ where: { company_id: companyId, status: "pending" } }),
      Leave.count({ where: { company_id: companyId, status: "pending" } }),
      ProductionAlert.count({
        where: {
          company_id: companyId,
          status: { [Op.in]: ["pending", "acknowledged"] },
        },
      }),
      Expense.count({ where: { company_id: companyId, status: "pending" } }),
      Inventory.count({
        where: {
          company_id: companyId,
          is_active: true,
          available_stock: {
            [Op.lte]: sequelize.literal("minimum_stock_level"),
          },
        },
      }),
    ]);

    return success(res, {
      today,
      total_employees: totalEmployees,
      present_today: presentToday,
      absent_today: totalEmployees - presentToday,
      active_jobs: activeJobs,
      pending_orders: pendingOrders,
      pending_leaves: pendingLeaves,
      open_alerts: openAlerts,
      pending_expenses: pendingExpenses,
      low_stock_items: lowStockItems,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { daily, dashboard };
