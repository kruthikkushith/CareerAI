
import express from "express";
import { getAllJobs } from "../services/jobService.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { matchJobToCandidate } from "../utils/resumeAnalyzer.js";

const router = express.Router();

// Get jobs from configured employer sources
router.get("/", async (req, res) => {
  try {
    const result = await getAllJobs();

    res.json({
      success: true,
      message: "Job listings fetched successfully.",
      totalJobs: result.totalJobs,
      jobs: result.jobs,
      errors: result.errors,
    });
  } catch (error) {
    console.error("Job fetching error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch job listings.",
    });
  }
});

// Get personalized job recommendations for logged-in candidates
router.get(
  "/recommended",
  protect,
  authorize("CANDIDATE"),
  async (req, res) => {
    try {
      // Get manually entered profile skills
      const profileSkills = req.user.profile?.skills || [];

      // Get automatically detected resume skills
      const resumeSkills = req.user.profile?.resumeSkills || [];

      // Combine both skill lists and remove duplicates
      const candidateSkills = [
        ...new Set(
          [...profileSkills, ...resumeSkills].map((skill) =>
            skill.trim()
          ).filter(Boolean)
        ),
      ];

      // Fetch available jobs
      const result = await getAllJobs();

      // Match every job against candidate skills
      const recommendations = result.jobs.map((job) => {
        const analysis = matchJobToCandidate(job, candidateSkills);

        return {
          ...job,
          matchPercentage: analysis.matchPercentage,
          matchedSkills: analysis.matchedSkills,
          missingSkills: analysis.missingSkills,
          totalRequiredSkills: analysis.totalRequiredSkills,
          matchMessage: analysis.message,
        };
      });

      // Sort highest matching jobs first.
      // Jobs without enough skill information appear last.
      recommendations.sort((a, b) => {
        if (a.matchPercentage === null) return 1;
        if (b.matchPercentage === null) return -1;

        return b.matchPercentage - a.matchPercentage;
      });

      res.status(200).json({
        success: true,
        message: "Personalized job recommendations generated successfully.",
        totalJobs: recommendations.length,
        candidateSkills,
        recommendations,
        errors: result.errors,
      });
    } catch (error) {
      console.error("Job recommendation error:", error.message);

      res.status(500).json({
        success: false,
        message: "Unable to generate job recommendations.",
      });
    }
  }
);

export default router;
