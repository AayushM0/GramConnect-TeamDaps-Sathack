import SystemMeta from "../models/systemMeta.model.js";
import Complaint from "../models/complaint.model.js";
import crypto from "crypto";

/**
 * Check if the database content matches the given hash
 * @param {String} hash - The hash to verify against
 * @returns {Object} Verification result
 */
export async function verifyDatabaseIntegrity(hash) {
  try {
    // Fetch all complaints (sorted for deterministic order)
    const complaints = await Complaint.find().sort({ _id: 1 });

    // Generate a hash from all complaints data
    const complaintsData = JSON.stringify(
      complaints.map(c => ({
        id: c._id,
        title: c.title,
        description: c.description,
        category: c.category,
        submittedBy: c.submittedBy,
        hash: c.hash
      }))
    );

    const calculatedHash = crypto.createHash("sha256").update(complaintsData).digest("hex");

    return {
      isValid: calculatedHash === hash,
      calculatedHash,
      expectedHash: hash,
      complaintCount: complaints.length
    };
  } catch (error) {
    console.error("Error verifying database integrity:", error);
    throw error;
  }
}

/**
 * Get historical hash data for recovery purposes
 * @returns {Object} Historical hash information
 */
export async function getHistoricalHashData() {
  try {
    const systemMeta = await SystemMeta.findById("main");
    if (!systemMeta) {
      throw new Error("SystemMeta not found");
    }

    return {
      currentHash: systemMeta.globalHash,
      previousHash: systemMeta.previousHash,
      hashHistory: systemMeta.hashHistory || [],
      version: systemMeta.version
    };
  } catch (error) {
    console.error("Error getting historical hash data:", error);
    throw error;
  }
}

/**
 * Check for tampering by comparing current database state with historical hashes
 * @returns {Object} Tamper detection result
 */
export async function detectTampering() {
  try {
    const systemMeta = await SystemMeta.findById("main");
    if (!systemMeta) {
      throw new Error("SystemMeta not found");
    }

    const historicalData = await getHistoricalHashData();
    
    // Verify current database integrity against current hash
    const currentVerification = await verifyDatabaseIntegrity(systemMeta.globalHash);
    
    // Check against previous hash
    const previousVerification = await verifyDatabaseIntegrity(systemMeta.previousHash);
    
    // Check against historical hashes
    const historicalVerifications = [];
    if (systemMeta.hashHistory) {
      for (const history of systemMeta.hashHistory.slice(-5)) { // Check last 5
        const verification = await verifyDatabaseIntegrity(history.hash);
        historicalVerifications.push({
          hash: history.hash,
          timestamp: history.timestamp,
          version: history.version,
          isValid: verification.isValid
        });
      }
    }
    
    return {
      current: {
        hash: systemMeta.globalHash,
        databaseValid: currentVerification.isValid,
        complaintCount: currentVerification.complaintCount
      },
      previous: {
        hash: systemMeta.previousHash,
        databaseValid: previousVerification.isValid,
        complaintCount: previousVerification.complaintCount
      },
      historical: historicalVerifications,
      tamperingDetected: !currentVerification.isValid,
      recoverableToPrevious: previousVerification.isValid,
      recoverableToHistorical: historicalVerifications.some(h => h.isValid)
    };
  } catch (error) {
    console.error("Error detecting tampering:", error);
    throw error;
  }
}
