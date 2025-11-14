import { ethers } from 'ethers';
import { BLOCKCHAIN_CONFIG, provider, getSigner } from './config.js';

let contractInstance = null;

/**
 * Initialize the contract instance
 */
export const initializeContract = async () => {
  try {
    // Set the contract address from environment variables
    BLOCKCHAIN_CONFIG.CONTRACT_ADDRESS = process.env.SYSTEM_HASH_CONTRACT_ADDRESS || '';
    
    console.log('Blockchain config:', BLOCKCHAIN_CONFIG);
    console.log('Contract address from environment:', process.env.SYSTEM_HASH_CONTRACT_ADDRESS);
    
    if (!BLOCKCHAIN_CONFIG.CONTRACT_ADDRESS) {
      throw new Error('Contract address not set. Please set SYSTEM_HASH_CONTRACT_ADDRESS in environment variables.');
    }
    
    if (BLOCKCHAIN_CONFIG.CONTRACT_ADDRESS === '') {
      throw new Error('Contract address is empty string');
    }
    
    const signer = await getSigner();
    contractInstance = new ethers.Contract(
      BLOCKCHAIN_CONFIG.CONTRACT_ADDRESS,
      BLOCKCHAIN_CONFIG.CONTRACT_ABI,
      signer
    );
    
    console.log('✅ Blockchain contract initialized successfully');
    return true;
  } catch (error) {
    console.error('❌ Failed to initialize blockchain contract:', error.message);
    console.error('Error stack:', error.stack);
    return false;
  }
};

/**
 * Set the system hash on the blockchain
 * @param {string} hash - The hash to store
 * @returns {Promise<string>} - Transaction hash
 */
export const setSystemHash = async (hash) => {
  if (!contractInstance) {
    throw new Error('Contract not initialized. Call initializeContract() first.');
  }
  
  try {
    const tx = await contractInstance.setHash(hash);
    await tx.wait(); // Wait for the transaction to be mined
    console.log(`✅ System hash set on blockchain: ${hash}`);
    return tx.hash;
  } catch (error) {
    console.error('❌ Failed to set system hash on blockchain:', error.message);
    throw error;
  }
};

/**
 * Get the current system hash from the blockchain
 * @returns {Promise<string>} - The current system hash
 */
export const getSystemHash = async () => {
  if (!contractInstance) {
    throw new Error('Contract not initialized. Call initializeContract() first.');
  }
  
  try {
    const hash = await contractInstance.getHash();
    console.log(`✅ Retrieved system hash from blockchain: ${hash}`);
    return hash;
  } catch (error) {
    console.error('❌ Failed to get system hash from blockchain:', error.message);
    throw error;
  }
};

/**
 * Check if blockchain is connected
 * @returns {Promise<boolean>} - True if connected
 */
export const isBlockchainConnected = async () => {
  try {
    const network = await provider.getNetwork();
    return network.chainId !== undefined;
  } catch (error) {
    console.error('❌ Blockchain connection check failed:', error.message);
    return false;
  }
};