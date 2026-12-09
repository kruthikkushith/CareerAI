
import express from "express";
import JobApplication from "../models/JobApplication.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, authorize("CANDIDATE"));

// Get all applications belonging to the logged-in candidate.
router.get("/", async (req, res) => {
  try {
    const applications = await JobApplication.find({
      user: req.user._id,
    }).sort({ dateApplied: -1, createdAt: -1 });

    res.status(200).json({
      success: true,
      total: applications.length,
      applications,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to fetch applications.",
    });
  }
});

// Add a job application.
router.post("/", async (req, res) => {
  try {
    const {
      jobId,
      company,
      title,
      location,
      jobUrl,
      applicationUrl,
      status,
      dateApplied,
      notes,
    } = req.body;

    if (
      !jobId ||
      typeof jobId !== "string" ||
      !company ||
      typeof company !== "string" ||
      !title ||
      typeof title !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Job ID, company and title are required.",
      });
    }

    const existingApplication = await JobApplication.findOne({
      user: req.user._id,
      jobId: jobId.trim(),
    });

    if (existingApplication) {
      return res.status(409).json({
        success: false,
        message: "This job is already in your applications.",
      });
    }

    const application = await JobApplication.create({
      user: req.user._id,
      jobId: jobId.trim(),
      company: company.trim(),
      title: title.trim(),
      location: location || "",
      jobUrl: jobUrl || "",
      applicationUrl: applicationUrl || "",
      status: status || "Applied",
      dateApplied: dateApplied || Date.now(),
      notes: notes || "",
    });

    res.status(201).json({
      success: true,
      message: "Application added successfully.",
      application,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This job is already in your applications.",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to add application.",
    });
  }
});

// Update application status, date or notes.
router.patch("/:id", async (req, res) => {
  try {
    const allowedFields = ["status", "dateApplied", "notes"];
    const updates = {};

    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update.",
      });
    }

    const application = await JobApplication.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user._id,
      },
      { $set: updates },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Application updated successfully.",
      application,
    });
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid application details.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to update application.",
    });
  }
});

// Delete an application.
router.delete("/:id", async (req, res) => {
  try {
    const application = await JobApplication.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Application deleted successfully.",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to delete application.",
    });
  }
});

export default router;
