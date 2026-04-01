const express = require("express");
const router = express.Router();
const InventoryController = require("../controllers/InventoryController");
const { authenticate } = require("../middleware/auth");
const { checkTenant } = require("../middleware/tenant");
const { requireRole } = require("../middleware/role");

router.use(authenticate, checkTenant);

router.get("/low-stock", InventoryController.lowStock);
router.get("/", InventoryController.index);
router.post(
  "/",
  requireRole("admin", "super_admin"),
  InventoryController.store,
);
router.put(
  "/:id",
  requireRole("admin", "super_admin"),
  InventoryController.update,
);
router.delete(
  "/:id",
  requireRole("admin", "super_admin"),
  InventoryController.destroy,
);

module.exports = router;
