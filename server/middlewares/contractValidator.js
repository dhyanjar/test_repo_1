const { ethers } = require("ethers");

/**
 * Validates Ethereum addresses and contract transaction input parameters.
 */
const validateMint = (req, res, next) => {
  const { tokenURI } = req.body;
  if (!tokenURI || typeof tokenURI !== "string" || tokenURI.trim() === "") {
    return res.status(400).json({
      success: false,
      error: "Validation failed: 'tokenURI' is required and must be a non-empty string (URL or IPFS URI)."
    });
  }
  next();
};

const validateTransfer = (req, res, next) => {
  const { fromAddress, toAddress, tokenId } = req.body;

  if (!fromAddress || !ethers.utils.isAddress(fromAddress)) {
    return res.status(400).json({
      success: false,
      error: "Validation failed: 'fromAddress' is missing or not a valid Ethereum address."
    });
  }

  if (!toAddress || !ethers.utils.isAddress(toAddress)) {
    return res.status(400).json({
      success: false,
      error: "Validation failed: 'toAddress' is missing or not a valid Ethereum address."
    });
  }

  if (tokenId === undefined || tokenId === null || isNaN(Number(tokenId)) || Number(tokenId) < 1) {
    return res.status(400).json({
      success: false,
      error: "Validation failed: 'tokenId' must be a positive integer >= 1."
    });
  }

  next();
};

const validateTokenIdParam = (req, res, next) => {
  const { tokenId } = req.params;
  if (!tokenId || isNaN(Number(tokenId)) || Number(tokenId) < 1) {
    return res.status(400).json({
      success: false,
      error: "Validation failed: 'tokenId' parameter must be a positive integer >= 1."
    });
  }
  next();
};

const validateNftIdParam = (req, res, next) => {
  const { nftId } = req.params;
  if (!nftId || isNaN(Number(nftId)) || Number(nftId) < 1) {
    return res.status(400).json({
      success: false,
      error: "Validation failed: 'nftId' parameter must be a positive integer >= 1."
    });
  }
  next();
};

const validateEscrowList = (req, res, next) => {
  const { nftId, buyerAddress, purchasePrice, escrowAmount } = req.body;

  if (nftId === undefined || isNaN(Number(nftId)) || Number(nftId) < 1) {
    return res.status(400).json({
      success: false,
      error: "Validation failed: 'nftId' must be a positive integer >= 1."
    });
  }

  if (!buyerAddress || !ethers.utils.isAddress(buyerAddress)) {
    return res.status(400).json({
      success: false,
      error: "Validation failed: 'buyerAddress' is missing or not a valid Ethereum address."
    });
  }

  if (!purchasePrice || isNaN(Number(purchasePrice)) || Number(purchasePrice) <= 0) {
    return res.status(400).json({
      success: false,
      error: "Validation failed: 'purchasePrice' must be a positive number in ETH (e.g. '10.5')."
    });
  }

  if (!escrowAmount || isNaN(Number(escrowAmount)) || Number(escrowAmount) <= 0) {
    return res.status(400).json({
      success: false,
      error: "Validation failed: 'escrowAmount' must be a positive number in ETH (e.g. '2.0')."
    });
  }

  if (Number(escrowAmount) > Number(purchasePrice)) {
    return res.status(400).json({
      success: false,
      error: "Validation failed: 'escrowAmount' cannot exceed 'purchasePrice'."
    });
  }

  next();
};

const validateInspection = (req, res, next) => {
  const { nftId, passed } = req.body;

  if (nftId === undefined || isNaN(Number(nftId)) || Number(nftId) < 1) {
    return res.status(400).json({
      success: false,
      error: "Validation failed: 'nftId' must be a positive integer >= 1."
    });
  }

  if (typeof passed !== "boolean") {
    return res.status(400).json({
      success: false,
      error: "Validation failed: 'passed' must be a boolean (true or false)."
    });
  }

  next();
};

const validateEarnest = (req, res, next) => {
  const { nftId, amount } = req.body;

  if (nftId === undefined || isNaN(Number(nftId)) || Number(nftId) < 1) {
    return res.status(400).json({
      success: false,
      error: "Validation failed: 'nftId' must be a positive integer >= 1."
    });
  }

  if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
    return res.status(400).json({
      success: false,
      error: "Validation failed: 'amount' must be a positive number in ETH (e.g. '2.0')."
    });
  }

  next();
};

const validateApproval = (req, res, next) => {
  const { nftId, role, loanAmount } = req.body;

  if (nftId === undefined || isNaN(Number(nftId)) || Number(nftId) < 1) {
    return res.status(400).json({
      success: false,
      error: "Validation failed: 'nftId' must be a positive integer >= 1."
    });
  }

  const validRoles = ["buyer", "seller", "lender"];
  if (role && !validRoles.includes(role.toLowerCase())) {
    return res.status(400).json({
      success: false,
      error: `Validation failed: 'role' must be one of: ${validRoles.join(", ")}.`
    });
  }

  if (role && role.toLowerCase() === "lender" && loanAmount !== undefined) {
    if (isNaN(Number(loanAmount)) || Number(loanAmount) < 0) {
      return res.status(400).json({
        success: false,
        error: "Validation failed: 'loanAmount' must be a valid number in ETH."
      });
    }
  }

  next();
};

const validateFinalize = (req, res, next) => {
  const { nftId } = req.body;
  if (nftId === undefined || isNaN(Number(nftId)) || Number(nftId) < 1) {
    return res.status(400).json({
      success: false,
      error: "Validation failed: 'nftId' must be a positive integer >= 1."
    });
  }
  next();
};

module.exports = {
  validateMint,
  validateTransfer,
  validateTokenIdParam,
  validateNftIdParam,
  validateEscrowList,
  validateInspection,
  validateEarnest,
  validateApproval,
  validateFinalize
};
