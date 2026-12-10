const express = require("express");
const IssuerController = require("../controllers/issuer.controller");

const router = express.Router();

router.post("/issue-single", IssuerController.issueSingleCertificate);
router.post("/revoke", IssuerController.revokeCertificate);

module.exports = router;
