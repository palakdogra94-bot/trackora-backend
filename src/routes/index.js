const express = require("express");
const router = express.Router();

router.use("/auth", require("./auth"));
router.use("/admin-users", require("./adminUsers"));
router.use("/attendance", require("./attendance"));
router.use("/location", require("./location"));
router.use("/locations", require("./location"));
router.use("/jobs", require("./jobs"));
router.use("/orders", require("./orders"));
router.use("/inventory", require("./inventory"));
router.use("/staff", require("./staff"));
router.use("/employees", require("./staff"));
router.use("/expenses", require("./expenses"));
router.use("/leaves", require("./leaves"));
router.use("/production-alerts", require("./productionAlerts"));
router.use("/reports", require("./reports"));

module.exports = router;
