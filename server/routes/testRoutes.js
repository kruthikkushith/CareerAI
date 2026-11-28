
import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

// Accessible to any logged-in user.
router.get("/profile", protect, (req, res) => {
  res.json({
    success: true,
    message: "Authentication successful!",
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
    },
  });
});

// Accessible only to admins.
router.get("/admin", protect, authorize("ADMIN"), (req, res) => {
  res.json({
    success: true,
    message: "Welcome to the CareerAI Admin API!",
    role: req.user.role,
  });
});

export default router;
