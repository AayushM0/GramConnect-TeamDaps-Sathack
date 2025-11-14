import { ethers } from 'ethers';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Read the ABI file synchronously
const abiPath = path.resolve(__dirname, 'SystemHash.json');
const SystemHashABI = JSON.parse(fs.readFileSync(abiPath, 'utf8'));

// Blockchain configuration (contract address will be set when needed)
const BLOCKCHAIN_CONFIG = {
  // Local Hardhat network
  LOCAL_NETWORK_URL: 'http://127.0.0.1:8545',
  
  // Contract address (will be set dynamically)
  CONTRACT_ADDRESS: '',
  
  // ABI for the SystemHash contract
  CONTRACT_ABI: SystemHashABI.abi
};

// Create provider and signer
const provider = new ethers.JsonRpcProvider(BLOCKCHAIN_CONFIG.LOCAL_NETWORK_URL);

// For development, we'll use the first account from Hardhat
const getSigner = async () => {
  const accounts = await provider.listAccounts();
  return accounts[0];
};

export { BLOCKCHAIN_CONFIG, provider, getSigner };