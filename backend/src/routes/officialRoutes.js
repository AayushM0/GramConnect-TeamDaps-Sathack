import express from "express";
import {
  registerOfficial,
  loginOfficial,
  getDashboard,
  updateOfficial,
  deleteOfficial,
} from "../controllers/officialController.js";

const router = express.Router();

router.post("/register", registerOfficial);
router.post("/login", loginOfficial);
router.get("/dashboard", getDashboard);
router.put("/:id", updateOfficial);
router.delete("/:id", deleteOfficial);

export default router;
