const express = require("express");
const router = express.Router();
const AttendanceController = require("../controllers/AttendanceController");
const { authenticate } = require("../middleware/auth");
const { checkTenant } = require("../middleware/tenant");
const { upload } = require("../middleware/upload");

router.use(authenticate, checkTenant);

router.post(
  "/punch-in",
  upload.single("selfie_image"),
  AttendanceController.punchIn,
);
router.post("/punch-out", AttendanceController.punchOut);
router.get("/today", AttendanceController.today);
router.get("/history", AttendanceController.history);

module.exports = router;
