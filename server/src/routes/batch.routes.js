const express = require("express");
const multer = require("multer");
const os = require("os");
const BatchController = require("../controllers/batch.controller");

const router = express.Router();
const upload = multer({ dest: os.tmpdir() });

router.post("/process-csv", upload.single("file"), BatchController.uploadAndProcessBatch);
router.post("/anchor", BatchController.anchorBatch);

module.exports = router;
