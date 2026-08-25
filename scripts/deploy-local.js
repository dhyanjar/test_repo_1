const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("⏳ Deploying RealEstate.sol to local network...");
  
  const RealEstate = await ethers.getContractFactory("RealEstate");
  const realEstate = await RealEstate.deploy();
  await realEstate.deployed();
  
  console.log(`✅ Contract deployed at: ${realEstate.address}`);

  // Save the address
  const configDir = path.join(__dirname, "../server/config");
  if (!fs.existsSync(configDir)) {
    fs.mkdirSync(configDir, { recursive: true });
  }

  const filePath = path.join(configDir, "contract-address.json");
  fs.writeFileSync(filePath, JSON.stringify({ realEstateAddress: realEstate.address }, null, 2));
  
  console.log(`🔒 Address saved to server/config/contract-address.json`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
