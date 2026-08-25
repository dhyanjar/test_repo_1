const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("\n==================================================");
  console.log("⏳ Deploying Smart Contracts to local Hardhat network...");
  console.log("==================================================");

  const [seller, inspector, lender, buyer] = await ethers.getSigners();

  console.log(`\n📋 Deploying with accounts:`);
  console.log(`  • Seller (Deployer): ${seller.address}`);
  console.log(`  • Inspector:         ${inspector.address}`);
  console.log(`  • Lender:            ${lender.address}`);
  console.log(`  • Buyer:             ${buyer.address}`);

  // 1. Deploy RealEstate Contract
  const RealEstate = await ethers.getContractFactory("RealEstate");
  const realEstate = await RealEstate.deploy();
  await realEstate.deployed();
  console.log(`\n✅ RealEstate contract deployed at: ${realEstate.address}`);

  // 2. Deploy Escrow Contract
  const Escrow = await ethers.getContractFactory("Escrow");
  const escrow = await Escrow.deploy(
    realEstate.address,
    seller.address,
    inspector.address,
    lender.address
  );
  await escrow.deployed();
  console.log(`✅ Escrow contract deployed at:     ${escrow.address}`);

  // 3. Save addresses and account roles into server/config
  const configDir = path.join(__dirname, "../server/config");
  if (!fs.existsSync(configDir)) {
    fs.mkdirSync(configDir, { recursive: true });
  }

  const configData = {
    network: "localhost",
    realEstateAddress: realEstate.address,
    escrowAddress: escrow.address,
    accounts: {
      seller: seller.address,
      inspector: inspector.address,
      lender: lender.address,
      buyer: buyer.address
    },
    deployedAt: new Date().toISOString()
  };

  const filePath = path.join(configDir, "contract-address.json");
  fs.writeFileSync(filePath, JSON.stringify(configData, null, 2));

  console.log(`\n🔒 Configuration saved to: server/config/contract-address.json`);
  console.log("==================================================\n");
}

main().catch((error) => {
  console.error("❌ Deployment failed:", error);
  process.exitCode = 1;
});

