import Official from "../models/official.model.js";
import Complaint from "../models/complaint.model.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export const getDashboard = async (req, res) => {
  try {
    const { department, designation } = req.query;
    const officialId = req.query.officialId; // Get from JWT in production
    
    // Map department to complaint categories
    const departmentToCategoryMap = {
      "Water Supply": "water",
      "Electricity": "electricity",
      "Public Works": "roads",
      "Health": "healthcare",
      "Education": "education",
      "General": "other"
    };
    
    let filter = {};
    
    // Owner sees everything - no filters applied
    if (designation === "Owner") {
      // Owner has no location or department restrictions
      const complaints = await Complaint.find({});
      return res.json({ 
        total: complaints.length, 
        complaints,
        department: 'all',
        designation: 'Owner',
        filteredBy: null,
        level: 'all',
        note: 'Owner can see all complaints'
      });
    }
    
    // Filter by department/category for non-Owner officials
    if (department && departmentToCategoryMap[department]) {
      filter.category = departmentToCategoryMap[department];
    }
    
    // Filter by hierarchical level (Block, District, State)
    if (designation && ["Block", "District", "State"].includes(designation)) {
      filter.currentLevel = designation;
    }
    
    // Location-based filtering for non-Owner officials
    // In production, get location from official's record via officialId
    if (officialId) {
      const official = await Official.findById(officialId);
      if (official && official.location) {
        // Filter based on designation and location
        if (designation === "Block" && official.location.block) {
          filter["location.block"] = official.location.block;
          filter["location.district"] = official.location.district;
          filter["location.state"] = official.location.state;
        } else if (designation === "District" && official.location.district) {
          filter["location.district"] = official.location.district;
          filter["location.state"] = official.location.state;
        } else if (designation === "State" && official.location.state) {
          filter["location.state"] = official.location.state;
        }
      }
    }
    
    const complaints = await Complaint.find(filter);
    
    res.json({ 
      total: complaints.length, 
      complaints,
      department: department || 'all',
      designation: designation || 'all',
      filteredBy: department ? departmentToCategoryMap[department] : null,
      level: designation || 'all'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const registerOfficial = async (req, res) => {
  try {
    const { name, email, password, department, designation, phone, location } = req.body;
    const existingOfficial = await Official.findOne({ email });
    if (existingOfficial) return res.status(400).json({ message: "E-mail already in use." });

    const hashedPassword = await bcrypt.hash(password, 10);
    const official = await Official.create({
      name,
      email,
      password: hashedPassword,
      department,
      designation,
      phone,
      location
    });
    res.status(201).json({ message: "Official registered", official });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const loginOfficial = async (req, res) => {
  try {
    const { email, password } = req.body;
    const official = await Official.findOne({ email });
    if (!official) return res.status(404).json({ message: "Official not found" });

    const isMatch = await bcrypt.compare(password, official.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid credentials" });

    // Generate JWT token with department, designation, and location information
    const token = jwt.sign(
      { 
        id: official._id, 
        role: "official", 
        name: official.name,
        department: official.department,
        designation: official.designation,
        location: official.location
      },
      process.env.JWT_SECRET || "your-secret-key",
      { expiresIn: "7d" }
    );

    res.json({ message: "Login successful", token, official });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const updateOfficial = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    if (updates.password)
      updates.password = await bcrypt.hash(updates.password, 10);

    const official = await Official.findByIdAndUpdate(id, updates, { new: true });
    if (!official) return res.status(404).json({ message: "Official not found" });

    res.json({ message: "Official updated", official });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const deleteOfficial = async (req, res) => {
  try {
    const { id } = req.params;
    const official = await Official.findByIdAndDelete(id);
    if (!official) return res.status(404).json({ message: "Official not found" });

    res.json({ message: "Official deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
