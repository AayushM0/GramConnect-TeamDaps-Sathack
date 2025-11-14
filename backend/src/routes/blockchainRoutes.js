import express from "express";
import { setSystemHash, getSystemHash } from "../../blockchain/service.js";
import SystemMeta from "../models/systemMeta.model.js";

const router = express.Router();

/**
 * POST /update-hash
 * Updates the system hash on the blockchain and in MongoDB
 */
router.post("/update-hash", async (req, res) => {
  try {
    const { systemHash } = req.body;
    
    if (!systemHash) {
      return res.status(400).json({ 
        message: "systemHash is required in request body" 
      });
    }
    
    // Set the hash on the blockchain
    const txHash = await setSystemHash(systemHash);
    
    // Also update MongoDB SystemMeta for redundancy and historical tracking
    let systemMeta = await SystemMeta.findById("main");
    if (!systemMeta) {
      systemMeta = await SystemMeta.create({
        _id: "main",
        globalHash: systemHash,
        version: 1,
        lastUpdated: new Date()
      });
    } else {
      await SystemMeta.findByIdAndUpdate("main", {
        $set: {
          previousHash: systemMeta.globalHash,
          globalHash: systemHash,
          version: systemMeta.version + 1,
          lastUpdated: new Date()
        },
        $push: {
          hashHistory: {
            hash: systemMeta.globalHash,
            timestamp: systemMeta.lastUpdated,
            version: systemMeta.version
          }
        }
      });
    }
    
    res.status(200).json({
      message: "System hash updated successfully on blockchain and in MongoDB",
      transactionHash: txHash,
      systemHash: systemHash
    });
  } catch (error) {
    console.error("❌ Error updating system hash:", error);
    res.status(500).json({ 
      message: "Failed to update system hash on blockchain", 
      error: error.message 
    });
  }
});

/**
 * GET /get-hash
 * Retrieves the current system hash from the blockchain
 */
router.get("/get-hash", async (req, res) => {
  try {
    // Get the hash from the blockchain
    const systemHash = await getSystemHash();
    
    res.status(200).json({
      message: "System hash retrieved successfully",
      systemHash: systemHash
    });
  } catch (error) {
    console.error("❌ Error retrieving system hash:", error);
    res.status(500).json({ 
      message: "Failed to retrieve system hash from blockchain", 
      error: error.message 
    });
  }
});

export default router;