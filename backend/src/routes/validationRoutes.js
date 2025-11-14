import express from "express";
import {
  createValidationRequest,
  submitValidation,
  getPendingValidations,
  getValidationStats
} from "../controllers/validationController.js";

const router = express.Router();

// Official creates a validation request
router.post("/request", createValidationRequest);

// User responds to a validation request
router.post("/respond", submitValidation);

// Get pending validations for a user
router.get("/pending/:userId", getPendingValidations);

// Get validation statistics for a complaint
router.get("/stats/:complaintId", getValidationStats);

export default router;
