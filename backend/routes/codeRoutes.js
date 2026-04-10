const express = require("express");
const router = express.Router();
const codeController = require("../controllers/codeController");

// /api/code/analyze
router.post("/analyze", codeController.analyzeCode);

// /api/code/exhumate
router.post("/exhumate", codeController.exhumateCode);

module.exports = router;
