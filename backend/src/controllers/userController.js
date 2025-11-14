import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";

const JWT_SECRET = process.env.JWT_SECRET || "secretkey";

export const registerUser = async (req, res) => {
  try {
    const { name, phone, email, password, role, location } = req.body;
    
    // Log received data for debugging
    console.log('Registration attempt:', { name, email, phone, location });
    
    // Validate location data
    if (!location || !location.state || !location.district || !location.block) {
      return res.status(400).json({ 
        message: "Location information is required (state, district, block)",
        received: location 
      });
    }
    
    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ message: "E-mail already in use." });

    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Generate user hash from user data including location
    const userData = JSON.stringify({ 
      name, 
      phone, 
      email, 
      password: hashedPassword,
      location 
    });
    const hash = crypto.createHash("sha256").update(userData).digest("hex");
    
    const user = await User.create({
      name,
      phone,
      email,
      password: hashedPassword,
      role,
      location,
      hash
    });

    console.log('User registered successfully:', user.email);
    res.status(201).json({ message: "User registered successfully", user });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ error: err.message });
  }
};

export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found." });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ message: "Invalid credentials." });

    const token = jwt.sign(
      { id: user._id, role: user.role, name: user.name, location: user.location },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({ message: "Login successful", token, user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password");
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    let updateData = { ...req.body };

    if (updateData.password) {
      updateData.password = await bcrypt.hash(updateData.password, 10);
    }
    
    // If location is being updated, recalculate hash
    if (updateData.location) {
      const user = await User.findById(id);
      if (!user) return res.status(404).json({ message: "User not found." });
      
      const userData = JSON.stringify({
        name: updateData.name || user.name,
        phone: updateData.phone || user.phone,
        email: updateData.email || user.email,
        password: updateData.password || user.password,
        location: updateData.location
      });
      updateData.hash = crypto.createHash("sha256").update(userData).digest("hex");
      updateData.lastSynced = new Date();
    }

    const user = await User.findByIdAndUpdate(id, updateData, { new: true }).select("-password");
    if (!user) return res.status(404).json({ message: "User not found." });

    res.json({ message: "User updated successfully", user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findByIdAndDelete(id);
    if (!user) return res.status(404).json({ message: "User not found." });

    res.json({ message: "User deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
