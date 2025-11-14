import CommunityValidation from "../models/validation.model.js";
import Complaint from "../models/complaint.model.js";
import User from "../models/user.model.js";
import Official from "../models/official.model.js";
import { updateComplaintsCollectionHash } from "../utils/hashUtils.js";

const validation_threshold = 3;

// Official creates a validation request for a user
export const createValidationRequest = async (req, res) => {
  try {
    const { complaintId, officialId, targetUserId, message } = req.body;

    // Verify complaint exists
    const complaint = await Complaint.findById(complaintId);
    if (!complaint) return res.status(404).json({ message: "Complaint not found" });

    // Verify official exists
    const official = await Official.findById(officialId);
    if (!official) return res.status(404).json({ message: "Official not found" });

    // Verify user exists
    const user = await User.findById(targetUserId);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Check if validation request already exists
    const existing = await CommunityValidation.findOne({ 
      complaint: complaintId, 
      targetUser: targetUserId 
    });
    if (existing) {
      return res.status(400).json({ message: "Validation request already exists for this user" });
    }

    // Create validation request
    const validation = await CommunityValidation.create({
      complaint: complaintId,
      requestedBy: officialId,
      targetUser: targetUserId,
      message: message || "Please validate this complaint",
      status: "pending"
    });

    // Add to user's pending validations
    await User.findByIdAndUpdate(targetUserId, {
      $push: { pendingValidations: validation._id }
    });

    res.status(201).json({ 
      message: "Validation request sent to user", 
      validation 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// User responds to a validation request
export const submitValidation = async (req, res) => {
  try {
    const { validationId, userId, response, comments } = req.body;

    // Find validation request (don't populate complaint yet)
    const validation = await CommunityValidation.findById(validationId);
    if (!validation) return res.status(404).json({ message: "Validation request not found" });

    // Check if this validation is for this user
    if (validation.targetUser.toString() !== userId) {
      return res.status(403).json({ message: "This validation request is not for you" });
    }

    // Check if already responded
    if (validation.status !== "pending") {
      return res.status(400).json({ message: "You already responded to this request" });
    }

    // Update validation with user's response
    validation.userResponse = response;
    validation.userComments = comments;
    validation.status = response === "approve" ? "approved" : "rejected";
    await validation.save();

    // Remove from user's pending validations
    await User.findByIdAndUpdate(userId, {
      $pull: { pendingValidations: validationId }
    });

    // Check if complaint exists (it won't for tamper removal notifications)
    const complaintId = validation.complaint;
    const complaint = complaintId ? await Complaint.findById(complaintId) : null;
    
    // If no complaint, this is just a notification - acknowledge and return
    if (!complaint) {
      console.log("ℹ️  Notification acknowledged (no complaint - likely tamper removal alert)");
      return res.status(200).json({ 
        message: "Notification acknowledged", 
        validation,
        isNotification: true
      });
    }
    
    const isSubmitter = complaint.submittedBy.toString() === userId;

    console.log("DEBUG - Complaint submittedBy:", complaint.submittedBy.toString());
    console.log("DEBUG - User ID:", userId);
    console.log("DEBUG - Is Submitter:", isSubmitter);
    console.log("DEBUG - Response:", response);

    // Count approvals for this complaint
    const approvals = await CommunityValidation.countDocuments({ 
      complaint: complaintId, 
      userResponse: "approve" 
    });
    
    console.log("DEBUG - Total Approvals:", approvals);
    console.log("DEBUG - Threshold:", validation_threshold);
    
    let thresholdReached = false;
    let validationReason = null;
    
    // VALIDATION LOGIC:
    // 1. If the complaint submitter approves → INSTANT VALIDATION (Priority)
    // 2. Otherwise, if 3 or more users approve → VALIDATION
    if (isSubmitter && response === "approve") {
      // Complaint submitter approved - instant validation
      console.log("DEBUG - COMPLAINT SUBMITTER APPROVED - INSTANT VALIDATION");
      const updatedComplaint = await Complaint.findByIdAndUpdate(complaintId, { 
        communityValidated: true, 
        status: "closed" 
      }, { new: true });
      
      console.log("DEBUG - Updated Complaint:", updatedComplaint);
      
      thresholdReached = true;
      validationReason = "Complaint submitter approved (instant validation)";
      
      // Update global hash after complaint status change
      await updateComplaintsCollectionHash();
    } else if (approvals >= validation_threshold) {
      // Threshold of 3 approvals reached
      console.log("DEBUG - THRESHOLD REACHED - VALIDATING COMPLAINT");
      const updatedComplaint = await Complaint.findByIdAndUpdate(complaintId, { 
        communityValidated: true, 
        status: "closed" 
      }, { new: true });
      
      console.log("DEBUG - Updated Complaint:", updatedComplaint);
      
      thresholdReached = true;
      validationReason = `Majority validation: ${approvals} users approved (threshold: ${validation_threshold})`;
      
      // Update global hash after complaint status change
      await updateComplaintsCollectionHash();
    }

    res.status(200).json({ 
      message: "Validation response submitted", 
      validation,
      totalApprovals: approvals,
      isSubmitter: isSubmitter,
      thresholdReached: thresholdReached,
      validationReason: validationReason
    });
  } catch (err) {
    console.error("ERROR in submitValidation:", err);
    res.status(500).json({ error: err.message });
  }
};

// Get pending validations for a user
export const getPendingValidations = async (req, res) => {
  try {
    const { userId } = req.params;

    // Find the user
    const user = await User.findById(userId).populate({
      path: 'pendingValidations',
      populate: [
        { path: 'complaint' },
        { path: 'requestedBy' }
      ]
    });
    
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({
      message: "Pending validations fetched successfully",
      validations: user.pendingValidations
    });
  } catch (err) {
    console.error("Error fetching pending validations:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// Get validation statistics for a complaint
export const getValidationStats = async (req, res) => {
  try {
    const { complaintId } = req.params;

    const complaint = await Complaint.findById(complaintId);
    if (!complaint) {
      return res.status(404).json({ message: "Complaint not found" });
    }

    const totalValidations = await CommunityValidation.countDocuments({ complaint: complaintId });
    const approvals = await CommunityValidation.countDocuments({ complaint: complaintId, userResponse: "approve" });
    const rejections = await CommunityValidation.countDocuments({ complaint: complaintId, userResponse: "reject" });
    const pending = await CommunityValidation.countDocuments({ complaint: complaintId, status: "pending" });

    res.status(200).json({
      complaintId,
      totalValidations,
      approvals,
      rejections,
      pending,
      threshold: validation_threshold,
      validated: complaint.communityValidated
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
