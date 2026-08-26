const { ethers } = require("ethers");
const fs = require("fs");
const path = require("path");
const cacheService = require("./cacheService");

class ContractService {
  constructor() {
    this.rpcUrl = process.env.RPC_URL || "http://127.0.0.1:8545";
    
    // Standard Hardhat deterministic accounts
    this.defaultKeys = {
      seller: process.env.PRIVATE_KEY || "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80", // Account #0
      inspector: process.env.INSPECTOR_PRIVATE_KEY || "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d", // Account #1
      lender: process.env.LENDER_PRIVATE_KEY || "0x5de4111afa1a4b94908f83103eb2f95802e424d4b1fbed0a94197f9043b77357", // Account #2
      buyer: process.env.BUYER_PRIVATE_KEY || "0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6"  // Account #3
    };

    this.realEstateContract = null;
    this.escrowContract = null;
    this.addresses = {};
    this.accounts = {};

    this._initializeContracts();
  }

  _initializeContracts() {
    try {
      this.rpcUrl = process.env.RPC_URL || "http://127.0.0.1:8545";
      this.provider = new ethers.providers.JsonRpcProvider(this.rpcUrl);

      // Signers for platform roles
      this.sellerWallet = new ethers.Wallet(this.defaultKeys.seller, this.provider);
      this.inspectorWallet = new ethers.Wallet(this.defaultKeys.inspector, this.provider);
      this.lenderWallet = new ethers.Wallet(this.defaultKeys.lender, this.provider);
      this.buyerWallet = new ethers.Wallet(this.defaultKeys.buyer, this.provider);

      // 1. Load RealEstate Artifact
      const reArtifactPath = path.join(__dirname, "../../artifacts/contracts/RealEstate.sol/RealEstate.json");
      const escrowArtifactPath = path.join(__dirname, "../../artifacts/contracts/Escrow.sol/Escrow.json");

      let reAbi = null;
      let escrowAbi = null;

      if (fs.existsSync(reArtifactPath)) {
        reAbi = JSON.parse(fs.readFileSync(reArtifactPath, "utf8")).abi;
      }
      if (fs.existsSync(escrowArtifactPath)) {
        escrowAbi = JSON.parse(fs.readFileSync(escrowArtifactPath, "utf8")).abi;
      }

      // 2. Load Contract Addresses
      const addressPath = path.join(__dirname, "../config/contract-address.json");
      if (fs.existsSync(addressPath)) {
        const config = JSON.parse(fs.readFileSync(addressPath, "utf8"));
        this.addresses = {
          realEstate: process.env.CONTRACT_ADDRESS || config.realEstateAddress,
          escrow: process.env.ESCROW_ADDRESS || config.escrowAddress
        };
        this.accounts = config.accounts || {};
      } else {
        this.addresses = {
          realEstate: process.env.CONTRACT_ADDRESS,
          escrow: process.env.ESCROW_ADDRESS
        };
      }

      // 3. Instantiate Contracts
      if (reAbi && this.addresses.realEstate) {
        this.realEstateContract = new ethers.Contract(this.addresses.realEstate, reAbi, this.sellerWallet);
      }

      if (escrowAbi && this.addresses.escrow) {
        this.escrowContract = new ethers.Contract(this.addresses.escrow, escrowAbi, this.sellerWallet);
      }

      if (this.addresses.realEstate) {
        console.log(`\n=== WEB3 SERVICE READY ===`);
        console.log(`• RealEstate: ${this.addresses.realEstate}`);
        if (this.addresses.escrow) {
          console.log(`• Escrow:     ${this.addresses.escrow}`);
        }
        console.log(`===========================\n`);
      }
    } catch (err) {
      console.error("Contract initialization notice:", err.message);
    }
  }

  async _assertContractDeployed(address, contractName = "Contract") {
    if (!address) {
      throw new Error(`Smart contracts not configured: ${contractName} address is missing.`);
    }
    const code = await this.provider.getCode(address);
    if (!code || code === "0x" || code === "0x0") {
      throw new Error(
        `No contract bytecode found at ${address} for ${contractName}. The blockchain node may have been restarted. Please run 'npx hardhat run scripts/deploy-local.js --network localhost' to deploy the contracts.`
      );
    }
  }

  _getSignerForRole(role) {
    switch (role?.toLowerCase()) {
      case "inspector":
        return this.inspectorWallet;
      case "lender":
        return this.lenderWallet;
      case "buyer":
        return this.buyerWallet;
      case "seller":
      default:
        return this.sellerWallet;
    }
  }

  // ==========================================
  // REALESTATE (NFT) METHODS
  // ==========================================

  async mintProperty(tokenURI) {
    this._initializeContracts();
    await this._assertContractDeployed(this.addresses.realEstate, "RealEstate");

    const tx = await this.realEstateContract.mint(tokenURI);
    const receipt = await tx.wait();

    // Verify transaction actually emitted an ERC721 Transfer event
    let tokenId = null;
    if (receipt && receipt.events) {
      const transferEvent = receipt.events.find(e => e.event === "Transfer");
      if (transferEvent && transferEvent.args && transferEvent.args.tokenId) {
        tokenId = transferEvent.args.tokenId.toString();
      }
    }

    if (!tokenId) {
      try {
        const totalSupply = await this.realEstateContract.totalSupply();
        tokenId = totalSupply.toString();
      } catch (err) {
        // If both event and totalSupply fail, the target address was not a valid RealEstate contract
        throw new Error(
          `Contract at ${this.addresses.realEstate} did not emit a Transfer event or return total supply. Ensure RealEstate contract is deployed.`
        );
      }
    }

    await cacheService.invalidateToken(tokenId);

    return {
      tokenId,
      tokenURI,
      minter: this.sellerWallet.address,
      transactionHash: receipt.transactionHash,
      blockNumber: receipt.blockNumber,
      gasUsed: receipt.gasUsed.toString()
    };
  }

  async transferProperty(fromAddress, toAddress, tokenId) {
    this._initializeContracts();
    await this._assertContractDeployed(this.addresses.realEstate, "RealEstate");

    const tx = await this.realEstateContract.transferFrom(fromAddress, toAddress, tokenId);
    const receipt = await tx.wait();

    await cacheService.invalidateToken(tokenId);

    return {
      tokenId: tokenId.toString(),
      from: fromAddress,
      to: toAddress,
      transactionHash: receipt.transactionHash,
      blockNumber: receipt.blockNumber,
      gasUsed: receipt.gasUsed.toString()
    };
  }

  async getOwner(tokenId) {
    const cacheKey = `owner:${tokenId}`;
    const cached = await cacheService.get(cacheKey);
    if (cached) return cached;

    this._initializeContracts();
    await this._assertContractDeployed(this.addresses.realEstate, "RealEstate");

    const owner = await this.realEstateContract.ownerOf(tokenId);
    await cacheService.set(cacheKey, owner, 30);
    return owner;
  }

  async getTokenURI(tokenId) {
    const cacheKey = `metadata:${tokenId}`;
    const cached = await cacheService.get(cacheKey);
    if (cached) return cached;

    this._initializeContracts();
    await this._assertContractDeployed(this.addresses.realEstate, "RealEstate");

    const uri = await this.realEstateContract.tokenURI(tokenId);
    await cacheService.set(cacheKey, uri, 300); // Metadata is immutable, cache for 5 mins
    return uri;
  }

  async getTotalSupply() {
    const cacheKey = `totalSupply`;
    const cached = await cacheService.get(cacheKey);
    if (cached !== null && cached !== undefined) return cached;

    this._initializeContracts();
    await this._assertContractDeployed(this.addresses.realEstate, "RealEstate");

    const total = await this.realEstateContract.totalSupply();
    const formatted = total.toString();
    await cacheService.set(cacheKey, formatted, 15);
    return formatted;
  }

  async getPropertyDetails(tokenId) {
    const cacheKey = `property:${tokenId}`;
    const cached = await cacheService.get(cacheKey);
    if (cached) return cached;

    this._initializeContracts();
    await this._assertContractDeployed(this.addresses.realEstate, "RealEstate");

    const [owner, tokenURI] = await Promise.all([
      this.realEstateContract.ownerOf(tokenId),
      this.realEstateContract.tokenURI(tokenId)
    ]);

    const result = {
      tokenId: tokenId.toString(),
      owner,
      tokenURI,
      contractAddress: this.addresses.realEstate
    };

    await cacheService.set(cacheKey, result, 30);
    return result;
  }

  // ==========================================
  // ESCROW DEAL LIFECYCLE METHODS
  // ==========================================

  async getEscrowConfig() {
    this._initializeContracts();
    return {
      network: "localhost",
      realEstateAddress: this.addresses.realEstate,
      escrowAddress: this.addresses.escrow,
      accounts: {
        seller: this.accounts.seller || this.sellerWallet.address,
        inspector: this.accounts.inspector || this.inspectorWallet.address,
        lender: this.accounts.lender || this.lenderWallet.address,
        buyer: this.accounts.buyer || this.buyerWallet.address
      }
    };
  }

  async getEscrowStatus(nftId) {
    const cacheKey = `escrow:${nftId}`;
    const cached = await cacheService.get(cacheKey);
    if (cached) return cached;

    this._initializeContracts();
    await this._assertContractDeployed(this.addresses.escrow, "Escrow");

    const [
      isListed,
      purchasePriceWei,
      escrowAmountWei,
      buyerAddress,
      inspectionPassed,
      sellerAddress,
      inspectorAddress,
      lenderAddress,
      contractBalanceWei
    ] = await Promise.all([
      this.escrowContract.isListed(nftId),
      this.escrowContract.purchasePrice(nftId),
      this.escrowContract.escrowAmount(nftId),
      this.escrowContract.buyer(nftId),
      this.escrowContract.inspectionPassed(nftId),
      this.escrowContract.seller(),
      this.escrowContract.inspector(),
      this.escrowContract.lender(),
      this.escrowContract.getBalance()
    ]);

    // Check individual approval statuses
    let buyerApproved = false;
    let sellerApproved = false;
    let lenderApproved = false;

    if (isListed) {
      const [bApp, sApp, lApp] = await Promise.all([
        buyerAddress !== ethers.constants.AddressZero ? this.escrowContract.approval(nftId, buyerAddress) : false,
        this.escrowContract.approval(nftId, sellerAddress),
        this.escrowContract.approval(nftId, lenderAddress)
      ]);
      buyerApproved = bApp;
      sellerApproved = sApp;
      lenderApproved = lApp;
    }

    const purchasePrice = ethers.utils.formatEther(purchasePriceWei);
    const escrowAmount = ethers.utils.formatEther(escrowAmountWei);
    const currentBalance = ethers.utils.formatEther(contractBalanceWei);

    const isFunded = Number(currentBalance) >= Number(purchasePrice) && Number(purchasePrice) > 0;
    const canFinalize = isListed && inspectionPassed && buyerApproved && sellerApproved && lenderApproved && isFunded;

    const result = {
      nftId: nftId.toString(),
      isListed,
      buyer: buyerAddress,
      seller: sellerAddress,
      inspector: inspectorAddress,
      lender: lenderAddress,
      financials: {
        purchasePriceEth: purchasePrice,
        escrowAmountEth: escrowAmount,
        fundedBalanceEth: currentBalance,
        isFullyFunded: isFunded
      },
      milestones: {
        inspectionPassed,
        buyerApproved,
        sellerApproved,
        lenderApproved
      },
      canFinalize
    };

    await cacheService.set(cacheKey, result, 10);
    return result;
  }

  async listPropertyInEscrow(nftId, buyerAddress, purchasePriceEth, escrowAmountEth) {
    this._initializeContracts();
    await this._assertContractDeployed(this.addresses.realEstate, "RealEstate");
    await this._assertContractDeployed(this.addresses.escrow, "Escrow");

    const purchasePriceWei = ethers.utils.parseEther(purchasePriceEth.toString());
    const escrowAmountWei = ethers.utils.parseEther(escrowAmountEth.toString());

    // 1. Approve Escrow contract to take custody of the NFT
    const approveTx = await this.realEstateContract.connect(this.sellerWallet).approve(this.addresses.escrow, nftId);
    await approveTx.wait();

    // 2. Execute list in Escrow
    const listTx = await this.escrowContract.connect(this.sellerWallet).list(
      nftId,
      buyerAddress,
      purchasePriceWei,
      escrowAmountWei
    );
    const receipt = await listTx.wait();

    await cacheService.invalidateToken(nftId);

    return {
      nftId: nftId.toString(),
      buyer: buyerAddress,
      purchasePriceEth: purchasePriceEth.toString(),
      escrowAmountEth: escrowAmountEth.toString(),
      escrowVault: this.addresses.escrow,
      transactionHash: receipt.transactionHash,
      blockNumber: receipt.blockNumber
    };
  }

  async depositEarnest(nftId, amountEth) {
    this._initializeContracts();
    await this._assertContractDeployed(this.addresses.escrow, "Escrow");

    const valueWei = ethers.utils.parseEther(amountEth.toString());
    const tx = await this.escrowContract.connect(this.buyerWallet).depositEarnest(nftId, { value: valueWei });
    const receipt = await tx.wait();

    await cacheService.invalidateToken(nftId);

    return {
      nftId: nftId.toString(),
      depositedBy: this.buyerWallet.address,
      amountEth: amountEth.toString(),
      transactionHash: receipt.transactionHash,
      blockNumber: receipt.blockNumber
    };
  }

  async updateInspectionStatus(nftId, passed) {
    this._initializeContracts();
    await this._assertContractDeployed(this.addresses.escrow, "Escrow");

    const tx = await this.escrowContract.connect(this.inspectorWallet).updateInspectionStatus(nftId, passed);
    const receipt = await tx.wait();

    await cacheService.invalidateToken(nftId);

    return {
      nftId: nftId.toString(),
      inspectionPassed: passed,
      verifiedBy: this.inspectorWallet.address,
      transactionHash: receipt.transactionHash,
      blockNumber: receipt.blockNumber
    };
  }

  async approveEscrowSale(nftId, role = "seller", loanAmountEth = "0") {
    this._initializeContracts();
    await this._assertContractDeployed(this.addresses.escrow, "Escrow");

    const signer = this._getSignerForRole(role);
    let fundingTxHash = null;

    // In Solidity, approveSale is non-payable; remaining loan/mortgage funds are sent to receive()
    if (Number(loanAmountEth) > 0) {
      const fundTx = await signer.sendTransaction({
        to: this.addresses.escrow,
        value: ethers.utils.parseEther(loanAmountEth.toString())
      });
      const fundReceipt = await fundTx.wait();
      fundingTxHash = fundReceipt.transactionHash;
    }

    const tx = await this.escrowContract.connect(signer).approveSale(nftId);
    const receipt = await tx.wait();

    await cacheService.invalidateToken(nftId);

    return {
      nftId: nftId.toString(),
      approvedByRole: role,
      signerAddress: signer.address,
      fundedAmountEth: loanAmountEth.toString(),
      approvalTransactionHash: receipt.transactionHash,
      fundingTransactionHash: fundingTxHash,
      blockNumber: receipt.blockNumber
    };
  }

  async fundEscrow(nftId, amountEth, role = "lender") {
    this._initializeContracts();
    await this._assertContractDeployed(this.addresses.escrow, "Escrow");

    const signer = this._getSignerForRole(role);
    const fundTx = await signer.sendTransaction({
      to: this.addresses.escrow,
      value: ethers.utils.parseEther(amountEth.toString())
    });
    const receipt = await fundTx.wait();

    await cacheService.invalidateToken(nftId);

    return {
      nftId: nftId.toString(),
      fundedByRole: role,
      signerAddress: signer.address,
      amountEth: amountEth.toString(),
      transactionHash: receipt.transactionHash,
      blockNumber: receipt.blockNumber
    };
  }

  async finalizeEscrowSale(nftId) {
    this._initializeContracts();
    await this._assertContractDeployed(this.addresses.realEstate, "RealEstate");
    await this._assertContractDeployed(this.addresses.escrow, "Escrow");

    // Any authorized party or relayer can execute finalize once all conditions pass
    const tx = await this.escrowContract.connect(this.sellerWallet).finalizeSale(nftId);
    const receipt = await tx.wait();

    await cacheService.invalidateToken(nftId);

    const newOwner = await this.realEstateContract.ownerOf(nftId);

    return {
      nftId: nftId.toString(),
      status: "COMPLETED",
      newOwner,
      transactionHash: receipt.transactionHash,
      blockNumber: receipt.blockNumber,
      settlementReceipt: {
        gasUsed: receipt.gasUsed.toString()
      }
    };
  }

  async cancelEscrowSale(nftId) {
    this._initializeContracts();
    await this._assertContractDeployed(this.addresses.escrow, "Escrow");

    const tx = await this.escrowContract.connect(this.sellerWallet).cancelSale(nftId);
    const receipt = await tx.wait();

    await cacheService.invalidateToken(nftId);

    return {
      nftId: nftId.toString(),
      status: "CANCELLED",
      transactionHash: receipt.transactionHash,
      blockNumber: receipt.blockNumber
    };
  }
}

module.exports = new ContractService();
