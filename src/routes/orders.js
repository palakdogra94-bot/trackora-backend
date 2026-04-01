const express = require("express");
const router = express.Router();
const OrderController = require("../controllers/OrderController");
const { authenticate } = require("../middleware/auth");
const { checkTenant } = require("../middleware/tenant");
const { requireRole } = require("../middleware/role");

router.use(authenticate, checkTenant);

router.get("/", OrderController.index);
router.post("/", OrderController.store);
router.put(
  "/:id/approve",
  requireRole("admin", "super_admin"),
  OrderController.approve,
);

module.exports = router;
