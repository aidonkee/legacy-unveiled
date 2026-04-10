const express = require("express");
const router = express.Router();
const creditsController = require("../controllers/creditsController");

// /api/credits/balance
router.get("/balance", creditsController.getBalance);

// /api/credits/add
router.post("/add", creditsController.addCredits);

// /api/credits/deduct
router.post("/deduct", creditsController.deductCredits);

module.exports = router;
