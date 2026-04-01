const express = require("express");
const router = express.Router();
const ExpenseController = require("../controllers/ExpenseController");
const { authenticate } = require("../middleware/auth");
const { checkTenant } = require("../middleware/tenant");
const { requireRole } = require("../middleware/role");
const { upload } = require("../middleware/upload");

router.use(authenticate, checkTenant);

router.get("/", ExpenseController.index);
router.post("/", upload.single("receipt_image"), ExpenseController.store);
router.put(
  "/:id/approve",
  requireRole("admin", "super_admin"),
  ExpenseController.approve,
);

module.exports = router;
