import crypto from "crypto";
import Complaint from "../models/complaint.model.js";
import SystemMeta from "../models/systemMeta.model.js";
import User from "../models/user.model.js";

export async function updateComplaintsCollectionHash() {
  // 1️⃣ Fetch all complaints (sorted for deterministic order)
  const complaints = await Complaint.find().sort({ _id: 1 });

  // 2️⃣ Generate a hash from all complaints data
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

  const newHash = crypto.createHash("sha256").update(complaintsData).digest("hex");

  // 3️⃣ Fetch or create the SystemMeta document
  let systemMeta = await SystemMeta.findById("main");

  if (systemMeta) {
    // Add current hash to history before updating
    if (systemMeta.globalHash) {
      systemMeta.hashHistory = systemMeta.hashHistory || [];
      systemMeta.hashHistory.push({
        hash: systemMeta.globalHash,
        timestamp: systemMeta.lastUpdated,
        version: systemMeta.version
      });
      
      // Keep only last 10 history entries
      if (systemMeta.hashHistory.length > 10) {
        systemMeta.hashHistory = systemMeta.hashHistory.slice(-10);
      }
    }
    
    systemMeta.previousHash = systemMeta.globalHash;
    systemMeta.globalHash = newHash;
    systemMeta.version += 1;
    systemMeta.totalComplaints = complaints.length;
    systemMeta.lastUpdated = new Date();
    await systemMeta.save();
  } else {
    systemMeta = await SystemMeta.create({
      _id: "main",
      globalHash: newHash,
      previousHash: "",
      hashHistory: [],
      version: 1,
      totalComplaints: complaints.length,
      lastUpdated: new Date()
    });
  }

  // 4️⃣ Update all users' hash + lastSynced
  await User.updateMany({}, { $set: { hash: newHash, lastSynced: new Date() } });

  console.log("✅ SystemMeta updated with new complaints hash:", newHash);
  console.log("🔁 All users synced to latest system hash");

  return newHash;
}
