const express = require("express");
const router = express.Router();
const StaffController = require("../controllers/StaffController");
const { authenticate } = require("../middleware/auth");
const { checkTenant } = require("../middleware/tenant");
const { requireRole } = require("../middleware/role");

router.use(authenticate, checkTenant, requireRole("admin", "super_admin"));

router.get("/", StaffController.index);
router.post("/", StaffController.store);
router.put("/:id", StaffController.update);
router.delete("/:id", StaffController.destroy);
router.put("/:id/permissions", StaffController.permissions);

module.exports = router;
