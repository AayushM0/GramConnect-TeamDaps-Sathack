import { ethers } from "ethers";
import { network } from "hardhat";
import { fileURLToPath } from 'url';
import { dirname } from 'path';

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function main() {
  // Connect to the local network
  const { ethers: hardhatEthers } = await network.connect({
    network: "localhost",
    chainType: "generic",
  });

  // Get the contract factory
  const SystemHash = await hardhatEthers.getContractFactory("SystemHash");
  
  // Deploy the contract
  console.log("Deploying SystemHash contract...");
  const systemHash = await SystemHash.deploy();
  
  // Wait for deployment to complete
  await systemHash.waitForDeployment();
  
  // Get the deployed contract address
  const contractAddress = await systemHash.getAddress();
  
  console.log("SystemHash deployed to:", contractAddress);
  
  // Save the contract address to a file for the backend to use
  const fs = await import("fs");
  const path = await import("path");
  
  // Create the artifacts directory if it doesn't exist
  const artifactsDir = path.join(__dirname, "..", "..", "backend", "blockchain");
  if (!fs.existsSync(artifactsDir)) {
    fs.mkdirSync(artifactsDir, { recursive: true });
  }
  
  // Write contract address to environment file
  const envPath = path.join(__dirname, "..", "..", "backend", ".env");
  let envContent = "";
  
  if (fs.existsSync(envPath)) {
    envContent = fs.readFileSync(envPath, "utf8");
  }
  
  // Update or add the contract address
  if (envContent.includes("SYSTEM_HASH_CONTRACT_ADDRESS")) {
    envContent = envContent.replace(
      /SYSTEM_HASH_CONTRACT_ADDRESS=.*/g,
      `SYSTEM_HASH_CONTRACT_ADDRESS=${contractAddress}`
    );
  } else {
    envContent += `\nSYSTEM_HASH_CONTRACT_ADDRESS=${contractAddress}`;
  }
  
  fs.writeFileSync(envPath, envContent);
  console.log("Contract address saved to backend .env file");
  
  // Test the contract
  console.log("Testing contract functions...");
  
  // Set a test hash
  const testHash = "0x1234567890abcdef";
  const setTx = await systemHash.setHash(testHash);
  await setTx.wait();
  console.log("Set hash transaction hash:", setTx.hash);
  
  // Get the hash
  const retrievedHash = await systemHash.getHash();
  console.log("Retrieved hash:", retrievedHash);
  
  console.log("Deployment and testing completed successfully!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });