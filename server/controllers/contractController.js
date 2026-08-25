const contractService = require("../services/contractService");
const { parseEvmError } = require("../middlewares/contractErrorHandler");

class ContractController {
  // ==========================================
  // REALESTATE (NFT) CONTROLLERS
  // ==========================================

  async mint(req, res) {
    try {
      const { tokenURI } = req.body;
      const result = await contractService.mintProperty(tokenURI);

      return res.status(201).json({
        success: true,
        message: "Property NFT minted successfully on-chain.",
        data: result
      });
    } catch (error) {
      const { status, error: parsedErr } = parseEvmError(error);
      return res.status(status).json({ success: false, error: parsedErr });
    }
  }

  async transfer(req, res) {
    try {
      const { fromAddress, toAddress, tokenId } = req.body;
      const result = await contractService.transferProperty(fromAddress, toAddress, tokenId);

      return res.status(200).json({
        success: true,
        message: "Property title transferred successfully.",
        data: result
      });
    } catch (error) {
      const { status, error: parsedErr } = parseEvmError(error);
      return res.status(status).json({ success: false, error: parsedErr });
    }
  }

  async getOwner(req, res) {
    try {
      const { tokenId } = req.params;
      const owner = await contractService.getOwner(tokenId);

      return res.status(200).json({
        success: true,
        data: {
          tokenId: tokenId.toString(),
          owner
        }
      });
    } catch (error) {
      const { status, error: parsedErr } = parseEvmError(error);
      return res.status(status).json({ success: false, error: parsedErr });
    }
  }

  async getMetadata(req, res) {
    try {
      const { tokenId } = req.params;
      const tokenURI = await contractService.getTokenURI(tokenId);

      return res.status(200).json({
        success: true,
        data: {
          tokenId: tokenId.toString(),
          tokenURI
        }
      });
    } catch (error) {
      const { status, error: parsedErr } = parseEvmError(error);
      return res.status(status).json({ success: false, error: parsedErr });
    }
  }

  async getTotalSupply(req, res) {
    try {
      const totalSupply = await contractService.getTotalSupply();

      return res.status(200).json({
        success: true,
        data: {
          totalSupply: Number(totalSupply)
        }
      });
    } catch (error) {
      const { status, error: parsedErr } = parseEvmError(error);
      return res.status(status).json({ success: false, error: parsedErr });
    }
  }

  async getPropertyDetails(req, res) {
    try {
      const { tokenId } = req.params;
      const details = await contractService.getPropertyDetails(tokenId);

      return res.status(200).json({
        success: true,
        data: details
      });
    } catch (error) {
      const { status, error: parsedErr } = parseEvmError(error);
      return res.status(status).json({ success: false, error: parsedErr });
    }
  }

  // ==========================================
  // ESCROW DEAL LIFECYCLE CONTROLLERS
  // ==========================================

  async getEscrowConfig(req, res) {
    try {
      const config = await contractService.getEscrowConfig();
      return res.status(200).json({
        success: true,
        data: config
      });
    } catch (error) {
      const { status, error: parsedErr } = parseEvmError(error);
      return res.status(status).json({ success: false, error: parsedErr });
    }
  }

  async getEscrowStatus(req, res) {
    try {
      const { nftId } = req.params;
      const statusData = await contractService.getEscrowStatus(nftId);

      return res.status(200).json({
        success: true,
        data: statusData
      });
    } catch (error) {
      const { status, error: parsedErr } = parseEvmError(error);
      return res.status(status).json({ success: false, error: parsedErr });
    }
  }

  async listProperty(req, res) {
    try {
      const { nftId, buyerAddress, purchasePrice, escrowAmount } = req.body;
      const result = await contractService.listPropertyInEscrow(
        nftId,
        buyerAddress,
        purchasePrice,
        escrowAmount
      );

      return res.status(201).json({
        success: true,
        message: `Property NFT #${nftId} locked in Escrow vault and listed for sale.`,
        data: result
      });
    } catch (error) {
      const { status, error: parsedErr } = parseEvmError(error);
      return res.status(status).json({ success: false, error: parsedErr });
    }
  }

  async depositEarnest(req, res) {
    try {
      const { nftId, amount } = req.body;
      const result = await contractService.depositEarnest(nftId, amount);

      return res.status(200).json({
        success: true,
        message: `Earnest deposit of ${amount} ETH successfully deposited into Escrow.`,
        data: result
      });
    } catch (error) {
      const { status, error: parsedErr } = parseEvmError(error);
      return res.status(status).json({ success: false, error: parsedErr });
    }
  }

  async updateInspection(req, res) {
    try {
      const { nftId, passed } = req.body;
      const result = await contractService.updateInspectionStatus(nftId, passed);

      return res.status(200).json({
        success: true,
        message: `Inspection status for Property #${nftId} updated to: ${passed ? "PASSED" : "FAILED"}.`,
        data: result
      });
    } catch (error) {
      const { status, error: parsedErr } = parseEvmError(error);
      return res.status(status).json({ success: false, error: parsedErr });
    }
  }

  async approveSale(req, res) {
    try {
      const { nftId, role, loanAmount } = req.body;
      const result = await contractService.approveEscrowSale(nftId, role || "seller", loanAmount || "0");

      return res.status(200).json({
        success: true,
        message: `Sale approval granted by ${role || "seller"}${loanAmount && Number(loanAmount) > 0 ? ` with ${loanAmount} ETH loan funded` : ""}.`,
        data: result
      });
    } catch (error) {
      const { status, error: parsedErr } = parseEvmError(error);
      return res.status(status).json({ success: false, error: parsedErr });
    }
  }

  async fundEscrow(req, res) {
    try {
      const { nftId, amount, role } = req.body;
      const result = await contractService.fundEscrow(nftId, amount, role || "lender");

      return res.status(200).json({
        success: true,
        message: `Successfully transferred ${amount} ETH to Escrow contract balance.`,
        data: result
      });
    } catch (error) {
      const { status, error: parsedErr } = parseEvmError(error);
      return res.status(status).json({ success: false, error: parsedErr });
    }
  }

  async finalizeSale(req, res) {
    try {
      const { nftId } = req.body;
      const result = await contractService.finalizeEscrowSale(nftId);

      return res.status(200).json({
        success: true,
        message: `Sale finalized! Purchase funds disbursed to seller and Property NFT #${nftId} transferred to buyer.`,
        data: result
      });
    } catch (error) {
      const { status, error: parsedErr } = parseEvmError(error);
      return res.status(status).json({ success: false, error: parsedErr });
    }
  }

  async cancelSale(req, res) {
    try {
      const { nftId } = req.body;
      const result = await contractService.cancelEscrowSale(nftId);

      return res.status(200).json({
        success: true,
        message: `Escrow agreement cancelled. Funds and custody returned according to contract terms.`,
        data: result
      });
    } catch (error) {
      const { status, error: parsedErr } = parseEvmError(error);
      return res.status(status).json({ success: false, error: parsedErr });
    }
  }
}

module.exports = new ContractController();
