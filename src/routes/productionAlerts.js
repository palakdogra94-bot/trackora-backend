const express = require("express");
const router = express.Router();
const ProductionAlertController = require("../controllers/ProductionAlertController");
const { authenticate } = require("../middleware/auth");
const { checkTenant } = require("../middleware/tenant");
const { requireRole } = require("../middleware/role");

router.use(authenticate, checkTenant);

router.get("/", ProductionAlertController.index);
router.post("/", ProductionAlertController.store);
router.patch(
  "/:id/acknowledge",
  requireRole("admin", "super_admin"),
  ProductionAlertController.acknowledge,
);
router.patch(
  "/:id/resolve",
  requireRole("admin", "super_admin"),
  ProductionAlertController.resolve,
);

module.exports = router;
