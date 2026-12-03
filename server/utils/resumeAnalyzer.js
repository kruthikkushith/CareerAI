
const skillDatabase = [
  "JavaScript",
  "TypeScript",
  "Java",
  "Python",
  "C",
  "C++",
  "C#",
  "HTML",
  "CSS",
  "React",
  "Angular",
  "Vue",
  "Node.js",
  "Express.js",
  "MongoDB",
  "MySQL",
  "PostgreSQL",
  "SQL",
  "Firebase",
  "REST API",
  "Git",
  "GitHub",
  "Docker",
  "Kubernetes",
  "AWS",
  "Azure",
  "Machine Learning",
  "Deep Learning",
  "Artificial Intelligence",
  "Data Science",
  "Data Analysis",
  "Pandas",
  "NumPy",
  "TensorFlow",
  "PyTorch",
  "Scikit-learn",
  "OpenCV",
  "Power BI",
  "Tableau",
  "Excel",
  "Spring Boot",
  "Hibernate",
  "Bootstrap",
  "Tailwind CSS",
  "Next.js",
  "Django",
  "Flask",
  "PHP",
  "Linux",
  "Agile",
  "Jira"
];

export function extractSkills(resumeText) {
  if (!resumeText || typeof resumeText !== "string") {
    return [];
  }

  const normalizedText = resumeText.toLowerCase();

  const detectedSkills = skillDatabase.filter((skill) => {
    const normalizedSkill = skill.toLowerCase();

    const escapedSkill = normalizedSkill.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    const skillPattern = new RegExp(
      `(^|[^a-z0-9+#.])${escapedSkill}($|[^a-z0-9+#.])`,
      "i"
    );

    return skillPattern.test(normalizedText);
  });

  return detectedSkills;
}

// Compare resume skills with candidate profile skills
export function compareSkills(resumeSkills, profileSkills) {
  const normalize = (skill) => skill.trim().toLowerCase();

  const resumeSet = new Set(resumeSkills.map(normalize));
  const profileSet = new Set(profileSkills.map(normalize));

  const missingFromProfile = [...resumeSet].filter(
    (skill) => !profileSet.has(skill)
  );

  const missingFromResume = [...profileSet].filter(
    (skill) => !resumeSet.has(skill)
  );

  return {
    resumeSkills,
    profileSkills,
    missingFromProfile,
    missingFromResume,
    matchCount: [...resumeSet].filter((skill) => profileSet.has(skill)).length
  };
}

// Match a job against the candidate's skills
export function matchJobToCandidate(job, candidateSkills = []) {
  const jobText = `${job.title || ""} ${job.description || ""}`;

  const requiredSkills = extractSkills(jobText);

  const normalizedCandidateSkills = new Set(
    candidateSkills.map((skill) => skill.trim().toLowerCase())
  );

  const matchedSkills = requiredSkills.filter((skill) =>
    normalizedCandidateSkills.has(skill.toLowerCase())
  );

  const missingSkills = requiredSkills.filter(
    (skill) => !normalizedCandidateSkills.has(skill.toLowerCase())
  );

  const matchPercentage =
    requiredSkills.length > 0
      ? Math.round((matchedSkills.length / requiredSkills.length) * 100)
      : null;

  return {
    matchPercentage,
    matchedSkills,
    missingSkills,
    totalRequiredSkills: requiredSkills.length,
    message:
      matchPercentage === null
        ? "Not enough job skill information to calculate a match."
        : `${matchedSkills.length} of ${requiredSkills.length} detected job skills match your skills.`
  };
}
