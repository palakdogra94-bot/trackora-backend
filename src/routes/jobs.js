const express = require("express");
const router = express.Router();
const JobController = require("../controllers/JobController");
const { authenticate } = require("../middleware/auth");
const { checkTenant } = require("../middleware/tenant");
const { requireRole } = require("../middleware/role");
const { upload } = require("../middleware/upload");

router.use(authenticate, checkTenant);

router.get("/", JobController.index);
router.post("/", requireRole("admin", "super_admin"), JobController.store);
router.get("/:id", JobController.show);
router.put("/:id", requireRole("admin", "super_admin"), JobController.update);
router.post(
  "/complete",
  upload.single("completion_photo"),
  JobController.complete,
);

module.exports = router;
