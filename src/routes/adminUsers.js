const express = require("express");
const router = express.Router();
const AdminUserController = require("../controllers/AdminUserController");
const { authenticate } = require("../middleware/auth");
const { requireRole } = require("../middleware/role");

router.use(authenticate, requireRole("super_admin"));

router.get("/employees", AdminUserController.employees);
router.get("/", AdminUserController.index);
router.post("/", AdminUserController.store);
router.put("/:id", AdminUserController.update);
router.delete("/:id", AdminUserController.destroy);
router.patch("/:id/toggle-block", AdminUserController.toggleBlock);

module.exports = router;
