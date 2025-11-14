import Complaint from "../models/complaint.model.js";
// TensorFlow is optional; lazy-load if available
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { updateComplaintsCollectionHash } from "../utils/hashUtils.js";
import { autoEscalateComplaints, getEligibleForEscalation } from "../services/autoEscalation.js";
import { configureCloudinary } from "../config/cloudinary.js";
import { generateImageDescription, generateTitleAndCategory } from "../utils/imageProcessing.js";

export const createComplaint = async (req, res) => {
  // Configure Cloudinary when needed
  const cloudinary = configureCloudinary();
  
  try {
    let predictedCategory = "other"; // Default category
    let predictionMethod = "default";
    let title = req.body.title;
    let description = req.body.description;

    // If image is uploaded and description is not provided, generate it automatically
    if (req.file && !description) {
      try {
        console.log('Generating description from image:', req.file.path);
        description = await generateImageDescription(req.file.path);
        predictionMethod = "auto-generated";
        
        // Generate title and category from description if not provided
        if (!title) {
          const result = await generateTitleAndCategory(description);
          title = result.title;
          predictedCategory = result.category;
          predictionMethod = "AI-assisted";
        }
      } catch (error) {
        console.error("Failed to generate description from image:", error.message);
        // Continue with default values if AI processing fails
      }
    }

    // Use category from request body if provided, otherwise use predicted category
    const category = req.body.category || predictedCategory;

    // Parse location data if it comes as string (from FormData)
    let locationData = req.body.location;
    if (typeof locationData === 'string') {
      try {
        locationData = JSON.parse(locationData);
      } catch (e) {
        console.error('Failed to parse location:', e);
        locationData = {};
      }
    }

    // Generate unique hash for the complaint (using reproducible data only)
    const complaintData = JSON.stringify({
      title: title || 'Civic Issue Report', // Fallback title
      description: description || 'No description provided', // Fallback description
      category: category,
      submittedBy: req.body.submittedBy,
    });
    const hash = crypto.createHash('sha256').update(complaintData).digest('hex');

    const complaint = await Complaint.create({
      title: title || 'Civic Issue Report', // Fallback title
      description: description || 'No description provided', // Fallback description
      submittedBy: req.body.submittedBy,
      category: category,
      image: req.file ? req.file.path : null, // Cloudinary provides the full URL
      hash: hash,
      location: locationData,
      currentLevel: "Block", // All complaints start at Block level
    });

    res.status(201).json({
      message: `Complaint submitted successfully (${predictionMethod} category) - Assigned to Block level`,
      predictedCategory: category,
      complaint,
    });

    // 🧩 Update global complaints hash
    const overallHash = await updateComplaintsCollectionHash();
  } catch (err) {
    console.error("Complaint creation failed:", err);
    res.status(500).json({ error: err.message });
  }
};

export const getComplaints = async (req, res) => {
  try {
    const complaints = await Complaint.find().populate("submittedBy");
    res.json(complaints);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const updateComplaint = async (req, res) => {
  // Configure Cloudinary when needed
  const cloudinary = configureCloudinary();
  
  try {
    const { id } = req.params;
    let updateData = { ...req.body };

    if (req.file) {
      updateData.image = req.file.path; // Cloudinary provides the full URL
      // Note: Cloudinary automatically manages storage, no need to manually delete old images
    }

    const updated = await Complaint.findByIdAndUpdate(id, updateData, { new: true });
    if (!updated) return res.status(404).json({ error: "Complaint not found" });

    // 🧩 Update global hash
    const overallHash = await updateComplaintsCollectionHash();

    res.json({ message: "Complaint updated successfully", updated, overallHash });
  } catch (err) {
    console.error("Complaint update failed:", err);
    res.status(500).json({ error: err.message });
  }
};

export const updateComplaintStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    // Prevent admins from manually setting status to "closed"
    // Closed status can only be set through community validation
    if (status === 'closed') {
      return res.status(400).json({ 
        error: "Status cannot be manually set to 'closed'. Complaints can only be closed through community validation." 
      });
    }
    
    // Validate status value
    const validStatuses = ['submitted', 'in_progress', 'resolved'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ 
        error: `Invalid status. Allowed statuses are: ${validStatuses.join(', ')}` 
      });
    }
    
    const complaint = await Complaint.findByIdAndUpdate(id, { status }, { new: true });
    if (!complaint) return res.status(404).json({ message: "Complaint not found" });

    // 🧩 Update global hash
    const overallHash = await updateComplaintsCollectionHash();

    res.json({ message: "Status updated", complaint, overallHash });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const deleteComplaint = async (req, res) => {
  // Configure Cloudinary when needed
  const cloudinary = configureCloudinary();
  
  try {
    const { id } = req.params;
    const complaint = await Complaint.findById(id);
    if (!complaint) return res.status(404).json({ error: "Complaint not found" });

    if (complaint.image) {
      // Extract public ID from Cloudinary URL
      try {
        const urlParts = complaint.image.split('/');
        const publicIdWithExtension = urlParts[urlParts.length - 1];
        const publicId = publicIdWithExtension.split('.')[0];
        await cloudinary.uploader.destroy(`complaint_images/${publicId}`);
      } catch (err) {
        console.warn("Failed to delete image from Cloudinary:", err);
      }
    }

    await complaint.deleteOne();

    // 🧩 Update hash after deletion
    const overallHash = await updateComplaintsCollectionHash();

    res.json({ message: "Complaint deleted successfully", overallHash });
  } catch (err) {
    console.error("Complaint deletion failed:", err);
    res.status(500).json({ error: err.message });
  }
};

export const escalateComplaint = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    
    const complaint = await Complaint.findById(id);
    if (!complaint) return res.status(404).json({ error: "Complaint not found" });

    let newLevel;
    if (complaint.currentLevel === "Block") {
      newLevel = "District";
    } else if (complaint.currentLevel === "District") {
      newLevel = "State";
    } else {
      return res.status(400).json({ error: "Complaint is already at the highest level" });
    }

    complaint.escalationHistory.push({
      from: complaint.currentLevel,
      to: newLevel,
      reason: reason || "Escalated by admin"
    });
    
    complaint.currentLevel = newLevel;
    
    await complaint.save();

    res.json({ 
      message: `Complaint escalated from ${complaint.currentLevel} to ${newLevel}`,
      complaint
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const triggerAutoEscalation = async (req, res) => {
  try {
    const escalated = await autoEscalateComplaints();
    res.json({ 
      message: `Auto-escalation completed. ${escalated.length} complaints escalated.`,
      escalated
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getEligibleComplaints = async (req, res) => {
  try {
    const eligible = await getEligibleForEscalation();
    res.json(eligible);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};