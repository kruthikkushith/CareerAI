
import express from "express";
import { getAllJobs } from "../services/jobService.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { matchJobToCandidate } from "../utils/resumeAnalyzer.js";

const router = express.Router();

// Get jobs from configured employer sources
router.get("/", async (req, res) => {
  try {
    const result = await getAllJobs();

    res.status(200).json({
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

// Get personalized job recommendations
router.get(
  "/recommended",
  protect,
  authorize("CANDIDATE"),
  async (req, res) => {
    try {
      const profile = req.user.profile || {};

      // Candidate's manually entered and resume-detected skills
      const candidateSkills = [
        ...(profile.skills || []),
        ...(profile.resumeSkills || []),
      ]
        .filter((skill) => typeof skill === "string")
        .map((skill) => skill.trim())
        .filter(Boolean);

      // Remove duplicate skills
      const uniqueSkills = [
        ...new Map(
          candidateSkills.map((skill) => [
            skill.toLowerCase(),
            skill,
          ])
        ).values(),
      ];

      // Candidate information for the matching engine
      const candidateProfile = {
        skills: uniqueSkills,
        resumeSkills: [],
        experience: profile.experience || "",
        careerInterests: profile.careerInterests || [],
      };

      // Fetch available jobs
      const result = await getAllJobs();

      // Generate recommendations
      const recommendations = result.jobs.map((job) => {
        const analysis = matchJobToCandidate(job, candidateProfile);

        return {
          ...job,
          matchPercentage: analysis?.matchPercentage ?? null,
          matchedSkills: analysis?.matchedSkills || [],
          missingSkills: analysis?.missingSkills || [],
          totalRequiredSkills: analysis?.totalRequiredSkills || 0,
          matchMessage:
            analysis?.matchMessage ||
            "Not enough information to calculate a reliable match.",
          matchFactors: analysis?.matchFactors || [],
        };
      });

      // India-first sorting:
      // 1. India-based jobs
      // 2. Remote jobs explicitly eligible for India
      // 3. Worldwide remote jobs
      // 4. Remote jobs with unspecified country eligibility
      // 5. Location-restricted international jobs
      //
      // Within each location group, higher skill/profile matches rank first.
      recommendations.sort((a, b) => {
        const locationDifference =
          (b.locationPriority ?? 1) - (a.locationPriority ?? 1);

        if (locationDifference !== 0) {
          return locationDifference;
        }

        if (a.matchPercentage === null) return 1;
        if (b.matchPercentage === null) return -1;

        return b.matchPercentage - a.matchPercentage;
      });

      return res.status(200).json({
        success: true,
        message: "India-first personalized job recommendations generated successfully.",
        totalJobs: recommendations.length,
        candidateSkills: uniqueSkills,
        careerInterests: candidateProfile.careerInterests,
        recommendations,
        errors: result.errors,
      });
    } catch (error) {
      console.error("Job recommendation error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to generate job recommendations.",
      });
    }
  }
);

export default router;
