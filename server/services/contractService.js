const { ethers } = require("ethers");
const fs = require("fs");
const path = require("path");

class ContractService {
  constructor() {
    this.rpcUrl = process.env.RPC_URL || "http://127.0.0.1:8545";
    this.defaultPrivateKey = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
    this.contract = null;

    this._initializeContract();
  }

  _initializeContract() {
    try {
      this.rpcUrl = process.env.RPC_URL || "http://127.0.0.1:8545";
      this.provider = new ethers.providers.JsonRpcProvider(this.rpcUrl);
      this.wallet = new ethers.Wallet(process.env.PRIVATE_KEY || this.defaultPrivateKey, this.provider);

      // 1. Load the ABI
      const artifactPath = path.join(__dirname, "../../artifacts/contracts/RealEstate.sol/RealEstate.json");
      if (!fs.existsSync(artifactPath)) {
        console.warn("Artifacts not compiled yet. Please run 'npx hardhat compile'.");
        return;
      }
      const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));

      // 2. Load the contract address from environment variable or fallback to dynamic deployment config
      let realEstateAddress = process.env.CONTRACT_ADDRESS;
      
      if (!realEstateAddress) {
        const addressPath = path.join(__dirname, "../config/contract-address.json");
        if (fs.existsSync(addressPath)) {
          const config = JSON.parse(fs.readFileSync(addressPath, "utf8"));
          realEstateAddress = config.realEstateAddress;
        }
      }

      if (!realEstateAddress) {
        console.warn("Contract address not found. Please set CONTRACT_ADDRESS in .env or run local deployment script.");
        return;
      }

      // 3. Initialize Contract
      this.contract = new ethers.Contract(realEstateAddress, artifact.abi, this.wallet);
      
      console.log(`\n=== WEB3 SERVICE INITIALIZED ===`);
      console.log(`Connected to RealEstate at: ${realEstateAddress}`);
      console.log(`=================================\n`);
    } catch (err) {
      console.error("Failed to initialize contract service:", err.message);
    }
  }

  // --- RealEstate Specific Methods ---

  async mintProperty(tokenURI) {
    this._initializeContract();
    if (!this.contract) throw new Error("Contract not initialized. Deploy first.");
    try {
      const tx = await this.contract.mint(tokenURI);
      const receipt = await tx.wait();
      
      let tokenId = "1";
      try {
        const totalSupply = await this.contract.totalSupply();
        tokenId = totalSupply.toString();
      } catch (e) {
        if (receipt && receipt.events) {
          const transferEvent = receipt.events.find(e => e.event === 'Transfer');
          if (transferEvent && transferEvent.args && transferEvent.args.tokenId) {
            tokenId = transferEvent.args.tokenId.toString();
          }
        }
      }

      return {
        transactionHash: receipt ? receipt.transactionHash : tx.hash,
        tokenId: tokenId,
        blockNumber: receipt ? receipt.blockNumber : null
      };
    } catch (error) {
      console.error("Error minting property:", error.reason || error.message || error);
      throw new Error(error.reason || error.message || "Failed to mint property.");
    }
  }

  async transferProperty(fromAddress, toAddress, tokenId) {
    this._initializeContract();
    if (!this.contract) throw new Error("Contract not initialized. Deploy first.");
    try {
      // transferFrom(address from, address to, uint256 tokenId)
      const tx = await this.contract.transferFrom(fromAddress, toAddress, tokenId);
      const receipt = await tx.wait();
      return {
        transactionHash: receipt ? receipt.transactionHash : tx.hash,
        blockNumber: receipt ? receipt.blockNumber : null
      };
    } catch (error) {
      console.error("Error transferring property:", error.reason || error.message || error);
      throw new Error(error.reason || error.message || "Failed to transfer property.");
    }
  }
  
  async getOwner(tokenId) {
    this._initializeContract();
    if (!this.contract) throw new Error("Contract not initialized. Deploy first.");
    try {
      const owner = await this.contract.ownerOf(tokenId);
      return owner;
    } catch (error) {
      console.error("Error reading owner:", error.reason || error.message || error);
      throw new Error(error.reason || error.message || "Failed to get owner.");
    }
  }
}

module.exports = new ContractService();
