const express = require("express");
const RelayerController = require("../controllers/relayer.controller");

const router = express.Router();

router.post("/forward", RelayerController.forwardTransaction);

module.exports = router;
