const express = require("express");
const router = express.Router();
const contractController = require("../controllers/contractController");
const {
  validateMint,
  validateTransfer,
  validateTokenIdParam,
  validateNftIdParam,
  validateEscrowList,
  validateInspection,
  validateEarnest,
  validateApproval,
  validateFinalize
} = require("../middlewares/contractValidator");

// ==========================================
// 1. REALESTATE NFT (PROPERTY DEED) ROUTES
// ==========================================

// Mint a new property NFT
router.post("/mint", validateMint, contractController.mint.bind(contractController));

// Transfer property NFT title
router.post("/transfer", validateTransfer, contractController.transfer.bind(contractController));

// Get total properties minted on-chain
router.get("/total-supply", contractController.getTotalSupply.bind(contractController));

// Get on-chain owner of a property NFT
router.get("/owner/:tokenId", validateTokenIdParam, contractController.getOwner.bind(contractController));

// Get metadata IPFS URI of a property NFT
router.get("/metadata/:tokenId", validateTokenIdParam, contractController.getMetadata.bind(contractController));

// Get full property details (owner + metadata + contract address)
router.get("/property/:tokenId", validateTokenIdParam, contractController.getPropertyDetails.bind(contractController));


// ==========================================
// 2. ESCROW DEAL SETTLEMENT PROTOCOL ROUTES
// ==========================================

// Get deployed contract addresses and role configuration
router.get("/escrow/config", contractController.getEscrowConfig.bind(contractController));

// Get live deal status, funded balance & settlement readiness for a property
router.get("/escrow/status/:nftId", validateNftIdParam, contractController.getEscrowStatus.bind(contractController));

// List property into Escrow vault
router.post("/escrow/list", validateEscrowList, contractController.listProperty.bind(contractController));

// Buyer deposits earnest down payment
router.post("/escrow/deposit-earnest", validateEarnest, contractController.depositEarnest.bind(contractController));

// Authorized inspector marks physical property inspection status
router.post("/escrow/update-inspection", validateInspection, contractController.updateInspection.bind(contractController));

// Parties (Buyer, Seller, or Lender) grant deal approval & fund loan
router.post("/escrow/approve", validateApproval, contractController.approveSale.bind(contractController));

// Transfer funds directly into Escrow balance (e.g. Lender loan funding)
router.post("/escrow/fund", validateEarnest, contractController.fundEscrow.bind(contractController));

// Atomic final settlement execution
router.post("/escrow/finalize", validateFinalize, contractController.finalizeSale.bind(contractController));

// Cancel escrow deal and disburse refund
router.post("/escrow/cancel", validateFinalize, contractController.cancelSale.bind(contractController));

module.exports = router;
