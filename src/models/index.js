const sequelize = require("../config/database");
const { DataTypes } = require("sequelize");

// ── Model definitions ──────────────────────────────────────────────────────────

const Company = sequelize.define(
  "Company",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    name: { type: DataTypes.STRING(255), allowNull: false },
    slug: { type: DataTypes.STRING(255), allowNull: false, unique: true },
    email: { type: DataTypes.STRING(255) },
    phone: { type: DataTypes.STRING(20) },
    address: { type: DataTypes.TEXT },
    logo: { type: DataTypes.STRING(500) },
    plan: {
      type: DataTypes.ENUM("starter", "growth", "business", "enterprise"),
      defaultValue: "starter",
    },
    is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
    trial_ends_at: { type: DataTypes.DATE },
  },
  { tableName: "companies", paranoid: false },
);

// ────────────────────────────────────────────────────────────────────────────────

const User = sequelize.define(
  "User",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    company_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    name: { type: DataTypes.STRING(255), allowNull: false },
    email: { type: DataTypes.STRING(255), allowNull: false, unique: true },
    phone: { type: DataTypes.STRING(20) },
    password: { type: DataTypes.STRING(255), allowNull: false },
    role: {
      type: DataTypes.ENUM(
        "super_admin",
        "admin",
        "employee",
        "production_manager",
        "staff",
      ),
      defaultValue: "employee",
    },
    permissions: { type: DataTypes.JSON, defaultValue: [] },
    avatar: { type: DataTypes.STRING(500) },
    is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
    otp: { type: DataTypes.STRING(255) },
    otp_expires_at: { type: DataTypes.DATE },
    login_attempts: { type: DataTypes.INTEGER, defaultValue: 0 },
    locked_until: { type: DataTypes.DATE },
    deleted_at: { type: DataTypes.DATE },
  },
  { tableName: "users", paranoid: true, deletedAt: "deleted_at" },
);

// ────────────────────────────────────────────────────────────────────────────────

const Employee = sequelize.define(
  "Employee",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    company_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    employee_code: { type: DataTypes.STRING(50) },
    designation: { type: DataTypes.STRING(100) },
    department: { type: DataTypes.STRING(100) },
    joining_date: { type: DataTypes.DATEONLY },
    salary: { type: DataTypes.DECIMAL(10, 2) },
    address: { type: DataTypes.TEXT },
    emergency_contact: { type: DataTypes.STRING(20) },
  },
  { tableName: "employees" },
);

// ────────────────────────────────────────────────────────────────────────────────

const Attendance = sequelize.define(
  "Attendance",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    company_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    date: { type: DataTypes.DATEONLY, allowNull: false },
    punch_in_time: { type: DataTypes.DATE },
    punch_out_time: { type: DataTypes.DATE },
    punch_in_latitude: { type: DataTypes.DECIMAL(10, 7) },
    punch_in_longitude: { type: DataTypes.DECIMAL(10, 7) },
    punch_out_latitude: { type: DataTypes.DECIMAL(10, 7) },
    punch_out_longitude: { type: DataTypes.DECIMAL(10, 7) },
    punch_in_selfie: { type: DataTypes.STRING(500) },
    punch_out_selfie: { type: DataTypes.STRING(500) },
    punch_in_battery: { type: DataTypes.INTEGER },
    punch_in_network: { type: DataTypes.STRING(20) },
    punch_out_battery: { type: DataTypes.INTEGER },
    punch_out_network: { type: DataTypes.STRING(20) },
    total_distance_km: { type: DataTypes.DECIMAL(8, 2), defaultValue: 0 },
    total_stops: { type: DataTypes.INTEGER, defaultValue: 0 },
    working_minutes: { type: DataTypes.INTEGER, defaultValue: 0 },
    status: {
      type: DataTypes.ENUM("active", "completed", "absent"),
      defaultValue: "active",
    },
  },
  { tableName: "attendance" },
);

// ────────────────────────────────────────────────────────────────────────────────

const Location = sequelize.define(
  "Location",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    company_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    attendance_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    latitude: { type: DataTypes.DECIMAL(10, 7), allowNull: false },
    longitude: { type: DataTypes.DECIMAL(10, 7), allowNull: false },
    accuracy: { type: DataTypes.DECIMAL(8, 2) },
    battery_percentage: { type: DataTypes.INTEGER },
    network_status: { type: DataTypes.STRING(20) },
    gps_enabled: { type: DataTypes.BOOLEAN, defaultValue: true },
    is_stop: { type: DataTypes.BOOLEAN, defaultValue: false },
    stop_duration_minutes: { type: DataTypes.INTEGER },
    is_mock_location: { type: DataTypes.BOOLEAN, defaultValue: false },
    speed_kmh: { type: DataTypes.DECIMAL(8, 2) },
    is_suspicious_speed: { type: DataTypes.BOOLEAN, defaultValue: false },
    synced_from_cache: { type: DataTypes.BOOLEAN, defaultValue: false },
    recorded_at: { type: DataTypes.DATE, allowNull: false },
  },
  { tableName: "locations" },
);

// ────────────────────────────────────────────────────────────────────────────────

const Job = sequelize.define(
  "Job",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    company_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    assigned_to: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    created_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    company_name: { type: DataTypes.STRING(255), allowNull: false },
    company_address: { type: DataTypes.STRING(1000), allowNull: false },
    gps_latitude: { type: DataTypes.DECIMAL(10, 7) },
    gps_longitude: { type: DataTypes.DECIMAL(10, 7) },
    job_description: { type: DataTypes.TEXT, allowNull: false },
    deadline: { type: DataTypes.DATEONLY, allowNull: false },
    priority: {
      type: DataTypes.ENUM("low", "medium", "high", "urgent"),
      defaultValue: "medium",
    },
    job_status: {
      type: DataTypes.ENUM("pending", "assigned", "in_progress", "completed"),
      defaultValue: "pending",
    },
  },
  { tableName: "jobs_tracker" },
);

// ────────────────────────────────────────────────────────────────────────────────

const JobReport = sequelize.define(
  "JobReport",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    job_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    company_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    remarks: { type: DataTypes.TEXT },
    concerned_person_name: { type: DataTypes.STRING(255) },
    concerned_person_number: { type: DataTypes.STRING(20) },
    owner_mobile_number: { type: DataTypes.STRING(20) },
    completion_photo: { type: DataTypes.STRING(500), field: "photo" },
    completion_latitude: { type: DataTypes.DECIMAL(10, 7) },
    completion_longitude: { type: DataTypes.DECIMAL(10, 7) },
    completion_distance_m: {
      type: DataTypes.DECIMAL(10, 2),
      field: "distance_from_job_meters",
    },
  },
  { tableName: "job_reports" },
);

// ────────────────────────────────────────────────────────────────────────────────

const Inventory = sequelize.define(
  "Inventory",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    company_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    product_name: { type: DataTypes.STRING(255), allowNull: false },
    sku: { type: DataTypes.STRING(100) },
    available_stock: { type: DataTypes.INTEGER, defaultValue: 0 },
    minimum_stock_level: { type: DataTypes.INTEGER, defaultValue: 0 },
    unit_price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    unit: { type: DataTypes.STRING(20), defaultValue: "pcs" },
    is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
  },
  { tableName: "inventory" },
);

// ────────────────────────────────────────────────────────────────────────────────

const Order = sequelize.define(
  "Order",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    company_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    job_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    created_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    customer_name: { type: DataTypes.STRING(255), allowNull: false },
    notes: { type: DataTypes.TEXT },
    total_amount: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
    status: {
      type: DataTypes.ENUM("pending", "approved", "rejected"),
      defaultValue: "pending",
    },
    approved_by: { type: DataTypes.INTEGER.UNSIGNED },
    approved_at: { type: DataTypes.DATE },
    rejection_reason: { type: DataTypes.TEXT },
  },
  { tableName: "orders" },
);

// ────────────────────────────────────────────────────────────────────────────────

const OrderItem = sequelize.define(
  "OrderItem",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    order_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    inventory_id: { type: DataTypes.INTEGER.UNSIGNED },
    product_name: { type: DataTypes.STRING(255), allowNull: false },
    quantity: { type: DataTypes.INTEGER, allowNull: false },
    price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    total: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  },
  { tableName: "order_items" },
);

// ────────────────────────────────────────────────────────────────────────────────

const Expense = sequelize.define(
  "Expense",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    company_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    expense_type: { type: DataTypes.STRING(100), allowNull: false },
    amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    receipt_image: { type: DataTypes.STRING(500) },
    description: { type: DataTypes.TEXT },
    expense_date: { type: DataTypes.DATEONLY, allowNull: false },
    status: {
      type: DataTypes.ENUM("pending", "approved", "rejected"),
      defaultValue: "pending",
    },
    approved_by: { type: DataTypes.INTEGER.UNSIGNED },
    approved_at: { type: DataTypes.DATE },
    rejection_reason: { type: DataTypes.TEXT },
  },
  { tableName: "expenses" },
);

// ────────────────────────────────────────────────────────────────────────────────

const Leave = sequelize.define(
  "Leave",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    company_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    leave_type: {
      type: DataTypes.ENUM("casual", "sick", "earned", "unpaid"),
      allowNull: false,
    },
    from_date: { type: DataTypes.DATEONLY, allowNull: false },
    to_date: { type: DataTypes.DATEONLY, allowNull: false },
    total_days: { type: DataTypes.INTEGER, allowNull: false },
    reason: { type: DataTypes.TEXT, allowNull: false },
    status: {
      type: DataTypes.ENUM("pending", "approved", "rejected"),
      defaultValue: "pending",
    },
    approved_by: { type: DataTypes.INTEGER.UNSIGNED },
    approved_at: { type: DataTypes.DATE },
    rejection_reason: { type: DataTypes.TEXT },
  },
  { tableName: "leaves" },
);

// ────────────────────────────────────────────────────────────────────────────────

const ProductionAlert = sequelize.define(
  "ProductionAlert",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    company_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    created_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    inventory_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    product_name: { type: DataTypes.STRING(255), allowNull: false },
    required_quantity: { type: DataTypes.INTEGER, allowNull: false },
    current_stock: { type: DataTypes.INTEGER, allowNull: false },
    employee_note: { type: DataTypes.TEXT },
    status: {
      type: DataTypes.ENUM("pending", "acknowledged", "resolved"),
      defaultValue: "pending",
    },
    acknowledged_by: { type: DataTypes.INTEGER.UNSIGNED },
    acknowledged_at: { type: DataTypes.DATE },
    resolved_by: { type: DataTypes.INTEGER.UNSIGNED },
    resolved_at: { type: DataTypes.DATE },
    resolution_notes: { type: DataTypes.TEXT },
  },
  { tableName: "production_alerts" },
);

// ────────────────────────────────────────────────────────────────────────────────

const ActivityLog = sequelize.define(
  "ActivityLog",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    company_id: { type: DataTypes.INTEGER.UNSIGNED },
    user_id: { type: DataTypes.INTEGER.UNSIGNED },
    action: { type: DataTypes.STRING(100), allowNull: false },
    entity_type: { type: DataTypes.STRING(50) },
    entity_id: { type: DataTypes.INTEGER.UNSIGNED },
    ip_address: { type: DataTypes.STRING(45) },
    user_agent: { type: DataTypes.TEXT },
  },
  { tableName: "activity_logs", updatedAt: false },
);

const BatteryLog = sequelize.define(
  "BatteryLog",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    company_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    battery_percentage: { type: DataTypes.INTEGER, allowNull: false },
    is_low: { type: DataTypes.BOOLEAN, defaultValue: false },
    recorded_at: { type: DataTypes.DATE, allowNull: false },
  },
  { tableName: "battery_logs", updatedAt: false },
);

// ── Associations ───────────────────────────────────────────────────────────────

Company.hasMany(User, { foreignKey: "company_id" });
User.belongsTo(Company, { foreignKey: "company_id", as: "company" });

User.hasOne(Employee, { foreignKey: "user_id", as: "employee" });
Employee.belongsTo(User, { foreignKey: "user_id" });

User.hasMany(Attendance, { foreignKey: "user_id" });
Attendance.belongsTo(User, { foreignKey: "user_id", as: "user" });

Attendance.hasMany(Location, { foreignKey: "attendance_id", as: "locations" });
Location.belongsTo(Attendance, { foreignKey: "attendance_id" });

User.hasMany(Location, { foreignKey: "user_id" });
Location.belongsTo(User, { foreignKey: "user_id", as: "user" });

Job.belongsTo(User, { foreignKey: "assigned_to", as: "assignedEmployee" });
Job.belongsTo(User, { foreignKey: "created_by", as: "creator" });
Job.hasOne(JobReport, { foreignKey: "job_id", as: "report" });
Job.hasMany(Order, { foreignKey: "job_id", as: "orders" });

JobReport.belongsTo(Job, { foreignKey: "job_id" });
JobReport.belongsTo(User, { foreignKey: "user_id" });

Order.hasMany(OrderItem, { foreignKey: "order_id", as: "items" });
OrderItem.belongsTo(Order, { foreignKey: "order_id" });
Order.belongsTo(User, { foreignKey: "created_by", as: "creator" });
Order.belongsTo(Job, { foreignKey: "job_id", as: "job" });

Expense.belongsTo(User, { foreignKey: "user_id", as: "user" });
Leave.belongsTo(User, { foreignKey: "user_id", as: "user" });

ProductionAlert.belongsTo(User, { foreignKey: "created_by", as: "creator" });
ProductionAlert.belongsTo(Inventory, {
  foreignKey: "inventory_id",
  as: "inventory",
});

// ────────────────────────────────────────────────────────────────────────────────

module.exports = {
  sequelize,
  Company,
  User,
  Employee,
  Attendance,
  Location,
  Job,
  JobReport,
  Inventory,
  Order,
  OrderItem,
  Expense,
  Leave,
  ProductionAlert,
  ActivityLog,
  BatteryLog,
};
