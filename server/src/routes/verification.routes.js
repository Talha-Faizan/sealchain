const express = require("express");
const VerificationController = require("../controllers/verification.controller");

const router = express.Router();

router.post("/telemetry", VerificationController.logVerificationEvent);
router.post("/register-proofs", VerificationController.registerBatchProofs);
router.get("/proof/:leafHash", VerificationController.getBatchProof);
router.get("/lookup/:leafHash", VerificationController.lookupCertificate);

module.exports = router;
