const { ethers } = require("hardhat");

// A Generic Wrapper representing a Backend or Frontend Application Instance
class GenericWeb3Integration {
  constructor(contractAddress, abi, signer) {
    this.contract = new ethers.Contract(contractAddress, abi, signer);
  }

  // Connect a different user (signer) to this contract instance
  connectAs(newSigner) {
    return new GenericWeb3Integration(this.contract.address, this.contract.interface, newSigner);
  }

  // Generic read method
  async read(methodName, ...args) {
    return await this.contract[methodName](...args);
  }

  // Generic write method (waits for transaction confirmation)
  async write(methodName, ...args) {
    const tx = await this.contract[methodName](...args);
    const receipt = await tx.wait();
    return receipt;
  }
}

async function main() {
  console.log("🚀 Starting Local Web3 Transfer Operation Demo...\n");

  // 1. Get local accounts automatically provided by Hardhat Network
  const [deployer, seller, buyer] = await ethers.getSigners();
  console.log(`👤 Deployer Address: ${deployer.address}`);
  console.log(`👤 Seller Address:   ${seller.address}`);
  console.log(`👤 Buyer Address:    ${buyer.address}\n`);

  // 2. Deploy the RealEstate Contract to the local in-memory blockchain
  console.log("⏳ Deploying RealEstate.sol...");
  const RealEstate = await ethers.getContractFactory("RealEstate");
  const realEstate = await RealEstate.deploy();
  await realEstate.deployed();
  console.log(`✅ Contract deployed at: ${realEstate.address}\n`);

  // 3. Initialize the Generic Integration Class
  // Extracting ABI dynamically format for Ethers v5
  const abi = realEstate.interface.format(ethers.utils.FormatTypes.json);
  
  // Create simulated app instances for Seller and Buyer
  const sellerApp = new GenericWeb3Integration(realEstate.address, abi, seller);
  const buyerApp = sellerApp.connectAs(buyer); // Simulate buyer connecting their wallet

  // 4. Seller Mints a New Property (NFT)
  console.log("🏗️  Seller is minting a new Real Estate Property (NFT)...");
  const mintReceipt = await sellerApp.write("mint", "https://api.rentverse.com/metadata/1");
  
  // Read totalSupply to get the minted token ID
  const totalSupply = await sellerApp.read("totalSupply");
  const tokenId = totalSupply.toString();
  console.log(`🎉 Minted Token ID: #${tokenId} in Block ${mintReceipt.blockNumber}\n`);

  // Verify initial ownership
  let owner = await sellerApp.read("ownerOf", tokenId);
  console.log(`🏠 Current Owner of Token #${tokenId}: ${owner}`);
  console.log(`   (Matches Seller? ${owner === seller.address})\n`);

  // 5. Execute Transfer Operation
  console.log(`💸 Seller is transferring Token #${tokenId} to Buyer...`);
  // using ERC721 standard transferFrom(from, to, tokenId)
  const transferReceipt = await sellerApp.write("transferFrom", seller.address, buyer.address, tokenId);
  console.log(`✅ Transfer successful! Block: ${transferReceipt.blockNumber}`);
  console.log(`   Gas Used: ${transferReceipt.gasUsed.toString()}\n`);

  // 6. Verify New Ownership
  owner = await buyerApp.read("ownerOf", tokenId);
  console.log(`🏠 New Owner of Token #${tokenId}: ${owner}`);
  console.log(`   (Matches Buyer? ${owner === buyer.address})\n`);

  console.log("🏁 Demo Complete! The local web3 network has safely processed the transaction.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
