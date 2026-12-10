const express = require("express");
const AnalyticsController = require("../controllers/analytics.controller");

const router = express.Router();

router.get("/gas-benchmarks", AnalyticsController.getGasBenchmarks);
router.get("/stats", AnalyticsController.getPlatformStats);

module.exports = router;
