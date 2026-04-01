const express = require("express");
const router = express.Router();
const LocationController = require("../controllers/LocationController");
const { authenticate } = require("../middleware/auth");
const { checkTenant } = require("../middleware/tenant");
const { requireRole } = require("../middleware/role");

router.use(authenticate, checkTenant);

// Employee routes
router.post("/update", LocationController.update);
router.post("/batch-sync", LocationController.batchSync);
router.get("/route", LocationController.route);
router.get("/route/:userId", LocationController.route);

// Admin + managers + staff
router.get(
  "/live",
  requireRole("admin", "super_admin", "production_manager", "staff"),
  LocationController.liveLocations,
);

module.exports = router;
