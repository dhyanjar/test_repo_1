/**
 * Standardized EVM and Blockchain Error Handler Middleware.
 * Translates smart contract reverts, JSON-RPC errors, and gas exceptions into clean HTTP responses.
 */
function parseEvmError(error) {
  // Extract deepest error message from ethers error structures
  let message = "";

  if (error.reason) {
    message = error.reason;
  } else if (error.data?.message) {
    message = error.data.message;
  } else if (error.error?.message) {
    message = error.error.message;
  } else if (error.body) {
    try {
      const parsedBody = JSON.parse(error.body);
      if (parsedBody.error?.message) {
        message = parsedBody.error.message;
      }
    } catch {
      // ignore
    }
  }

  if (!message) {
    message = error.message || "Unknown blockchain error";
  }

  // Handle ethers "processing response error" with underlying RPC payload
  if (message.includes("processing response error") && error.response) {
    try {
      const body = JSON.parse(error.response);
      if (body.error?.message) {
        message = body.error.message;
      }
    } catch {
      // ignore
    }
  }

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
  if (message.includes("doesn't have enough funds") || message.includes("insufficient funds") || message.includes("exceeds balance")) {
    return { status: 400, error: "Insufficient Funds: The signer account does not have enough ETH to pay for the requested transaction and gas. Check the account balance on your network." };
  }
  if (message.includes("Contract not initialized") || message.includes("No contract bytecode found") || message.includes("Calling an account which is not a contract") || message.includes("Smart contracts not configured")) {
    return { status: 503, error: message };
  }
  if (message.includes("did not emit a Transfer event")) {
    return { status: 500, error: message };
  }

  return { status: 500, error: message };
}

module.exports = {
  parseEvmError
};
