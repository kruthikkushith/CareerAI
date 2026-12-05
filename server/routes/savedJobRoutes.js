
import express from "express";
import SavedJob from "../models/SavedJob.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

// All saved-job routes require candidate authentication.
router.use(protect, authorize("CANDIDATE"));

// Get all saved jobs for the logged-in candidate.
router.get("/", async (req, res) => {
  try {
    const savedJobs = await SavedJob.find({
      user: req.user._id,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      total: savedJobs.length,
      savedJobs,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to fetch saved jobs.",
    });
  }
});

// Save a job.
router.post("/", async (req, res) => {
  try {
    const {
      jobId,
      company,
      title,
      location,
      jobUrl,
      applicationUrl,
    } = req.body;

    if (!jobId || !company || !title) {
      return res.status(400).json({
        success: false,
        message: "Job ID, company and title are required.",
      });
    }

    const existingJob = await SavedJob.findOne({
      user: req.user._id,
      jobId,
    });

    if (existingJob) {
      return res.status(409).json({
        success: false,
        message: "This job is already saved.",
      });
    }

    const savedJob = await SavedJob.create({
      user: req.user._id,
      jobId,
      company,
      title,
      location: location || "",
      jobUrl: jobUrl || "",
      applicationUrl: applicationUrl || "",
    });

    res.status(201).json({
      success: true,
      message: "Job saved successfully.",
      savedJob,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This job is already saved.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to save job.",
    });
  }
});

// Remove a saved job.
router.delete("/:jobId", async (req, res) => {
  try {
    const deletedJob = await SavedJob.findOneAndDelete({
      user: req.user._id,
      jobId: req.params.jobId,
    });

    if (!deletedJob) {
      return res.status(404).json({
        success: false,
        message: "Saved job not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Job removed from saved jobs.",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to remove saved job.",
    });
  }
});

export default router;
