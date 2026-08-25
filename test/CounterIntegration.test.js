const { expect } = require("chai");
const { ethers } = require("hardhat");

// This is a simulation of the application logic that would normally reside in your backend
class MyApplication {
  constructor(config) {
    // Standard ethers v5 contract initialization using the dynamic values passed from CI
    this.contract = new ethers.Contract(config.contractAddress, config.abi, config.signer);
  }

  async readCount() {
    return await this.contract.getCount();
  }

  async incrementCount() {
    const tx = await this.contract.increment();
    await tx.wait(); // Wait for block confirmation
  }
}

describe("CI/CD Smart Contract Integration", function () {
  it("Should simulate the production deployment lifecycle", async function () {
    // 1. Environment Setup (Hardhat handles the in-memory node automatically here)
    const [deployer] = await ethers.getSigners();
    
    // 2. Compilation & Deployment
    // Hardhat compiles automatically before running tests. Now we deploy it to the ephemeral network.
    const Counter = await ethers.getContractFactory("Counter");
    const contract = await Counter.deploy("TestCounter", 100);
    
    // In ethers v5, we use .deployed() instead of .waitForDeployment()
    await contract.deployed();

    // 3. Extract the dynamic address assigned by the CI local network
    const dynamicAddress = contract.address;

    // 4. Pass this address into your application logic
    const appInstance = new MyApplication({ 
      contractAddress: dynamicAddress,
      // In ethers v5, interface.format() is used instead of formatJson()
      abi: contract.interface.format(ethers.utils.FormatTypes.json),
      signer: deployer
    });

    // 5. Run Integration Assertions on the application logic
    // Verify initial state
    let count = await appInstance.readCount();
    expect(count.toString()).to.equal("100");

    // Perform an action
    await appInstance.incrementCount();

    // Verify modified state
    count = await appInstance.readCount();
    expect(count.toString()).to.equal("101");
  });
});
