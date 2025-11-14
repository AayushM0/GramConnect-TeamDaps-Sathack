import express from "express";
import multer from "multer";
import { configureCloudinary } from '../config/cloudinary.js';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import {
  createComplaint,
  getComplaints,
  updateComplaintStatus,
  updateComplaint,
  deleteComplaint,
  escalateComplaint,
  triggerAutoEscalation,
  getEligibleComplaints,
} from "../controllers/complaintController.js";
import { generateImageDescription, generateTitleAndCategory } from "../utils/imageProcessing.js";

const router = express.Router();

// Configure Cloudinary when setting up routes
const cloudinary = configureCloudinary();

// Configure Cloudinary storage
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'complaint_images',
    format: async (req, file) => 'jpg',
    public_id: (req, file) => Date.now() + "_" + file.originalname.split('.')[0],
  },
});

// For processing images, we'll use memory storage to avoid saving to Cloudinary unnecessarily
const processImageStorage = multer.memoryStorage();
const processImageUpload = multer({ storage: processImageStorage });

const upload = multer({ storage });

// Process image endpoint - for AI processing without saving complaint
router.post("/process-image", processImageUpload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No image provided" });
    }

    // Save the image temporarily to disk
    const fs = await import('fs');
    const path = await import('path');
    
    const tempDir = path.join(process.cwd(), 'temp');
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }
    
    const tempImagePath = path.join(tempDir, `${Date.now()}_${req.file.originalname}`);
    fs.writeFileSync(tempImagePath, req.file.buffer);
    
    // Generate description from image
    const description = await generateImageDescription(tempImagePath);
    
    // Generate title and category from description
    const { title, category } = await generateTitleAndCategory(description);
    
    // Clean up temporary file
    try {
      fs.unlinkSync(tempImagePath);
    } catch (error) {
      console.warn("Failed to delete temporary image:", error);
    }
    
    res.json({
      title,
      description,
      category
    });
  } catch (error) {
    console.error("Error processing image:", error);
    res.status(500).json({ error: error.message });
  }
});

router.post("/", upload.single("image"), createComplaint);
router.get("/", getComplaints);
router.get("/eligible-escalation", getEligibleComplaints);
router.post("/auto-escalate", triggerAutoEscalation);
router.put("/:id/status", updateComplaintStatus);
router.put("/:id/escalate", escalateComplaint);
router.put("/:id", upload.single("image"), updateComplaint);
router.delete("/:id", deleteComplaint);

export default router;