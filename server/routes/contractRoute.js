const express = require("express");
const { mintProperty, transferProperty, getOwner } = require("../controllers/contractController");
const router = express.Router();

router.post("/mint", mintProperty);
router.post("/transfer", transferProperty);
router.get("/owner/:tokenId", getOwner);

module.exports = router;
