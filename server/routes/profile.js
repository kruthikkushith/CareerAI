
import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { compareSkills } from "../utils/resumeAnalyzer.js";

const router = express.Router();

// GET LOGGED-IN CANDIDATE PROFILE
router.get("/", protect, (req, res) => {
  try {
    const user = req.user;

    const resumeSkills = user.profile?.resumeSkills || [];
    const profileSkills = user.profile?.skills || [];

    const skillAnalysis =
      resumeSkills.length > 0
        ? compareSkills(resumeSkills, profileSkills)
        : null;

    return res.status(200).json({
      success: true,
      message: "Profile fetched successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profile: user.profile,
        skillAnalysis,
      },
    });
  } catch (error) {
    console.error("Fetch Profile Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch profile.",
    });
  }
});

// UPDATE LOGGED-IN CANDIDATE PROFILE
router.put("/", protect, async (req, res) => {
  try {
    const {
      name,
      phone,
      location,
      skills,
      education,
      experience,
      careerInterests,
    } = req.body;

    const user = req.user;

    if (name !== undefined) {
      if (
        typeof name !== "string" ||
        name.trim().length < 2 ||
        name.trim().length > 60
      ) {
        return res.status(400).json({
          success: false,
          message: "Name must contain between 2 and 60 characters.",
        });
      }

      user.name = name.trim();
    }

    if (phone !== undefined) {
      if (typeof phone !== "string") {
        return res.status(400).json({
          success: false,
          message: "Phone number must be text.",
        });
      }

      user.profile.phone = phone.trim();
    }

    if (location !== undefined) {
      if (typeof location !== "string") {
        return res.status(400).json({
          success: false,
          message: "Location must be text.",
        });
      }

      user.profile.location = location.trim();
    }

    if (skills !== undefined) {
      if (
        !Array.isArray(skills) ||
        !skills.every((skill) => typeof skill === "string")
      ) {
        return res.status(400).json({
          success: false,
          message: "Skills must be provided as a list of text values.",
        });
      }

      user.profile.skills = skills
        .map((skill) => skill.trim())
        .filter((skill) => skill.length > 0);
    }

    if (education !== undefined) {
      if (typeof education !== "string") {
        return res.status(400).json({
          success: false,
          message: "Education must be text.",
        });
      }

      user.profile.education = education.trim();
    }

    if (experience !== undefined) {
      if (typeof experience !== "string") {
        return res.status(400).json({
          success: false,
          message: "Experience must be text.",
        });
      }

      user.profile.experience = experience.trim();
    }

    if (careerInterests !== undefined) {
      if (
        !Array.isArray(careerInterests) ||
        !careerInterests.every((interest) => typeof interest === "string")
      ) {
        return res.status(400).json({
          success: false,
          message: "Career interests must be provided as a list of text values.",
        });
      }

      user.profile.careerInterests = careerInterests
        .map((interest) => interest.trim())
        .filter((interest) => interest.length > 0);
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profile: user.profile,
      },
    });
  } catch (error) {
    console.error("Update Profile Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update profile.",
    });
  }
});

export default router;
