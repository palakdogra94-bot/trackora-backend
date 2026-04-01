const express = require("express");
const router = express.Router();
const ReportController = require("../controllers/ReportController");
const { authenticate } = require("../middleware/auth");
const { checkTenant } = require("../middleware/tenant");
const { requireRole } = require("../middleware/role");

router.use(authenticate, checkTenant);

router.get("/dashboard", ReportController.dashboard);
router.get(
  "/daily",
  requireRole("admin", "super_admin"),
  ReportController.daily,
);

module.exports = router;
