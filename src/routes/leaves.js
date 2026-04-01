const express = require("express");
const router = express.Router();
const LeaveController = require("../controllers/LeaveController");
const { authenticate } = require("../middleware/auth");
const { checkTenant } = require("../middleware/tenant");
const { requireRole } = require("../middleware/role");

router.use(authenticate, checkTenant);

router.get("/", LeaveController.index);
router.post("/", LeaveController.apply);
router.put(
  "/:id/approve",
  requireRole("admin", "super_admin"),
  LeaveController.approve,
);

module.exports = router;
