import express from "express";
import { getAllJobs } from "../services/jobService.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { matchJobToCandidate } from "../utils/resumeAnalyzer.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const result = await getAllJobs();
    return res.status(200).json({
      success: true,
      message: "Job listings fetched successfully.",
      totalJobs: result.totalJobs,
      jobs: result.jobs,
      errors: result.errors
    });
  } catch (error) {
    console.error("Job fetching error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to fetch job listings." });
  }
});

router.get("/recommended", protect, authorize("CANDIDATE"), async (req, res) => {
  try {
    const profile = req.user.profile || {};
    const candidateSkills = [
      ...(Array.isArray(profile.skills) ? profile.skills : []),
      ...(Array.isArray(profile.resumeSkills) ? profile.resumeSkills : [])
    ]
      .filter((skill) => typeof skill === "string")
      .map((skill) => skill.trim())
      .filter(Boolean);

    const uniqueSkills = [
      ...new Map(candidateSkills.map((skill) => [skill.toLowerCase(), skill])).values()
    ];

    const candidateProfile = {
      skills: uniqueSkills,
      resumeSkills: [],
      experience: profile.experience || "",
      careerInterests: Array.isArray(profile.careerInterests) ? profile.careerInterests : []
    };

    const result = await getAllJobs();
    const recommendations = result.jobs
      .map((job) => {
        const analysis = matchJobToCandidate(job, candidateProfile);
        if (!analysis || analysis.matchPercentage === null) return null;

        return {
          ...job,
          matchPercentage: analysis.matchPercentage,
          matchedSkills: analysis.matchedSkills || [],
          missingSkills: analysis.missingSkills || [],
          totalRequiredSkills: analysis.totalRequiredSkills || 0,
          jobSeniority: analysis.jobSeniority || "unknown",
          candidateSeniority: analysis.candidateSeniority || "unknown",
          requiredYears: analysis.requiredYears ?? null,
          fresherFriendly: analysis.fresherFriendly ?? false,
          matchMessage: analysis.matchMessage || "Match estimate unavailable.",
          matchFactors: analysis.matchFactors || []
        };
      })
      .filter(Boolean);

    // India eligibility is the first ranking dimension. Within the same
    // eligibility group, show fresher-friendly roles, then strongest matches.
    recommendations.sort((a, b) => {
      const locationDifference = (b.locationPriority ?? 1) - (a.locationPriority ?? 1);
      if (locationDifference !== 0) return locationDifference;

      const fresherDifference = Number(Boolean(b.fresherFriendly)) - Number(Boolean(a.fresherFriendly));
      if (fresherDifference !== 0) return fresherDifference;

      const matchDifference = (b.matchPercentage ?? 0) - (a.matchPercentage ?? 0);
      if (matchDifference !== 0) return matchDifference;

      return String(a.company || "").localeCompare(String(b.company || ""));
    });

    return res.status(200).json({
      success: true,
      message: "India-first technical job recommendations generated successfully.",
      totalJobs: recommendations.length,
      candidateSkills: uniqueSkills,
      careerInterests: candidateProfile.careerInterests,
      recommendations,
      errors: result.errors
    });
  } catch (error) {
    console.error("Job recommendation error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to generate job recommendations." });
  }
});

export default router;
