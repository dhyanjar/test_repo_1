/**
 * Standardized EVM and Blockchain Error Handler Middleware.
 * Translates smart contract reverts, JSON-RPC errors, and gas exceptions into clean HTTP responses.
 */
function parseEvmError(error) {
  const message = error.reason || error.data?.message || error.message || "Unknown blockchain error";

  // Check for common Solidity require() / revert reasons
  if (message.includes("Only seller can call this method")) {
    return { status: 403, error: "Unauthorized: Only the designated seller can execute this action." };
  }
  if (message.includes("Only inspector can call this method")) {
    return { status: 403, error: "Unauthorized: Only the authorized inspector can execute this action." };
  }
  if (message.includes("Only buyer can call this method")) {
    return { status: 403, error: "Unauthorized: Only the designated buyer can execute this action." };
  }
  if (message.includes("ERC721: caller is not token owner or approved") || message.includes("caller is not owner nor approved")) {
    return { status: 403, error: "Forbidden: Caller is not the owner or an approved operator for this token." };
  }
  if (message.includes("ERC721: invalid token ID") || message.includes("owner query for nonexistent token") || message.includes("URI query for nonexistent token")) {
    return { status: 404, error: "Not Found: The specified property Token ID does not exist on-chain." };
  }
  if (message.includes("Must have full purchase price") || message.includes("require(address(this).balance >= purchasePrice")) {
    return { status: 400, error: "Settlement Blocked: Escrow balance is insufficient. Buyer and Lender must fund the remaining purchase price before finalizing." };
  }
  if (message.includes("Inspection must pass") || message.includes("inspectionPassed")) {
    return { status: 400, error: "Settlement Blocked: Property inspection has not been completed or passed." };
  }
  if (message.includes("Buyer must approve") || message.includes("Seller must approve") || message.includes("Lender must approve")) {
    return { status: 400, error: "Settlement Blocked: All three parties (Buyer, Seller, and Lender) must grant approval before final settlement." };
  }
  if (message.includes("ECONNREFUSED") || message.includes("could not detect network") || message.includes("failed to connect to RPC")) {
    return { status: 503, error: "Blockchain RPC Node is offline or unreachable. Ensure your Hardhat node is running on port 8545." };
  }
  if (message.includes("Contract not initialized")) {
    return { status: 503, error: "Smart contracts not deployed. Please run 'npm run compile-contracts' and deploy to the local network." };
  }

  return { status: 500, error: message };
}

module.exports = {
  parseEvmError
};
