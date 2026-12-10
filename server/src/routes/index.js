const express = require("express");
const batchRoutes = require("./batch.routes");
const verificationRoutes = require("./verification.routes");
const analyticsRoutes = require("./analytics.routes");
const relayerRoutes = require("./relayer.routes");
const issuerRoutes = require("./issuer.routes");

const router = express.Router();

router.get("/health", (req, res) => {
  res.json({
    status: "ok",
    name: "SealChain API",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
  });
});

router.use("/batches", batchRoutes);
router.use("/verification", verificationRoutes);
router.use("/analytics", analyticsRoutes);
router.use("/relayer", relayerRoutes);
router.use("/issuer", issuerRoutes);

module.exports = router;
