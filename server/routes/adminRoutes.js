import express from "express";
import mongoose from "mongoose";
import User from "../models/User.js";
import JobApplication from "../models/JobApplication.js";
import SavedJob from "../models/SavedJob.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import JobControl from "../models/JobControl.js";
import {
  getAllJobs,
  getJobSourcesStatus,
  getJobSourceKey
} from "../services/jobService.js";
import jobSources from "../config/jobSources.js";

const router = express.Router();
router.use(protect, authorize("ADMIN"));

router.get("/dashboard", async (req, res) => {
  try {
    const [
      totalUsers, totalCandidates, activeCandidates, inactiveCandidates,
      totalAdmins, totalApplications, totalSavedJobs, applicationStatus, recentUsers
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: "CANDIDATE" }),
      User.countDocuments({ role: "CANDIDATE", isActive: true }),
      User.countDocuments({ role: "CANDIDATE", isActive: false }),
      User.countDocuments({ role: "ADMIN" }),
      JobApplication.countDocuments(),
      SavedJob.countDocuments(),
      JobApplication.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ]),
      User.find().select("name email role isActive createdAt")
        .sort({ createdAt: -1 }).limit(5).lean()
    ]);

    return res.json({
      success: true,
      stats: {
        totalUsers, totalCandidates, activeCandidates, inactiveCandidates,
        totalAdmins, totalApplications, totalSavedJobs,
        applicationStatus: applicationStatus.reduce((out, item) => {
          out[item._id] = item.count;
          return out;
        }, {})
      },
      recentUsers
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);
    return res.status(500).json({ success: false, message: "Unable to load admin dashboard." });
  }
});

router.get("/users", async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const filter = {};

    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { name: { $regex: escaped, $options: "i" } },
        { email: { $regex: escaped, $options: "i" } }
      ];
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .select("name email role isActive profile.location createdAt")
        .sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      User.countDocuments(filter)
    ]);

    return res.json({
      success: true,
      users,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
    });
  } catch (error) {
    console.error("Admin users list error:", error);
    return res.status(500).json({ success: false, message: "Unable to load users." });
  }
});

router.patch("/users/:id/status", async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid user ID." });
    }
    if (typeof isActive !== "boolean") {
      return res.status(400).json({ success: false, message: "isActive must be true or false." });
    }

    const target = await User.findById(id);
    if (!target) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    if (target.role === "ADMIN" && target._id.equals(req.user._id) && !isActive) {
      return res.status(400).json({ success: false, message: "You cannot deactivate your own admin account." });
    }

    if (target.role === "ADMIN" && target.isActive && !isActive) {
      const activeAdmins = await User.countDocuments({ role: "ADMIN", isActive: true });
      if (activeAdmins <= 1) {
        return res.status(400).json({ success: false, message: "The last active admin account cannot be deactivated." });
      }
    }

    target.isActive = isActive;
    await target.save();

    return res.json({
      success: true,
      message: `User account ${isActive ? "activated" : "deactivated"} successfully.`,
      user: { id: target._id, name: target.name, email: target.email, role: target.role, isActive: target.isActive }
    });
  } catch (error) {
    console.error("Admin update user status error:", error);
    return res.status(500).json({ success: false, message: "Unable to update user status." });
  }
});

// ==========================================
// ADMIN JOB MANAGEMENT
// ==========================================

// GET all jobs, including disabled jobs
router.get("/jobs", async (req, res) => {
  try {
    const result = await getAllJobs({ includeDisabled: true });

    return res.json({
      success: true,
      totalJobs: result.totalJobs,
      jobs: result.jobs,
      errors: result.errors
    });
  } catch (error) {
    console.error("Admin jobs error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load job listings."
    });
  }
});

// ENABLE OR DISABLE AN INDIVIDUAL JOB
router.patch("/jobs/:id/status", async (req, res) => {
  try {
    const { id } = req.params;
    const { enabled } = req.body;

    if (typeof enabled !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "enabled must be true or false."
      });
    }

    const result = await getAllJobs({ includeDisabled: true });
    const job = result.jobs.find((item) => item.id === id);

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found in the configured job sources."
      });
    }

    await JobControl.findOneAndUpdate(
      { key: `job:${id}` },
      {
        $set: {
          type: "JOB",
          enabled,
          company: job.company,
          platform: job.source,
          title: job.title
        }
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true
      }
    );

    return res.json({
      success: true,
      message: `Job ${enabled ? "enabled" : "disabled"} successfully.`,
      job: {
        id: job.id,
        title: job.title,
        company: job.company,
        enabled
      }
    });
  } catch (error) {
    console.error("Admin job status error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update job status."
    });
  }
});

// GET ALL CONFIGURED JOB SOURCES
router.get("/job-sources", async (req, res) => {
  try {
    const sources = await getJobSourcesStatus();

    return res.json({
      success: true,
      totalSources: sources.length,
      sources
    });
  } catch (error) {
    console.error("Admin job sources error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load job sources."
    });
  }
});

// ENABLE OR DISABLE A JOB SOURCE
router.patch("/job-sources/status", async (req, res) => {
  try {
    const { key, enabled } = req.body;

    if (typeof key !== "string" || !key.trim()) {
      return res.status(400).json({
        success: false,
        message: "A valid source key is required."
      });
    }

    if (typeof enabled !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "enabled must be true or false."
      });
    }

    const sources = await getJobSourcesStatus();
    const source = sources.find((item) => item.key === key);

    if (!source) {
      return res.status(404).json({
        success: false,
        message: "Configured job source not found."
      });
    }

    await JobControl.findOneAndUpdate(
      { key: source.key },
      {
        $set: {
          type: "SOURCE",
          enabled,
          company: source.company,
          platform: source.platform
        }
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true
      }
    );

    return res.json({
      success: true,
      message: `${source.company} source ${enabled ? "enabled" : "disabled"} successfully.`,
      source: {
        ...source,
        enabled
      }
    });
  } catch (error) {
    console.error("Admin source status error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update job source."
    });
  }
});


export default router;
