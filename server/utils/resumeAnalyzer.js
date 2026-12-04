
const skillDatabase = [
  "JavaScript", "TypeScript", "Java", "Python", "C", "C++", "C#",
  "HTML", "CSS", "React", "Angular", "Vue", "Node.js", "Express.js",
  "MongoDB", "MySQL", "PostgreSQL", "SQL", "Firebase", "REST API",
  "Git", "GitHub", "Docker", "Kubernetes", "AWS", "Azure",
  "Machine Learning", "Deep Learning", "Artificial Intelligence",
  "Data Science", "Data Analysis", "Pandas", "NumPy", "TensorFlow",
  "PyTorch", "Scikit-learn", "OpenCV", "Power BI", "Tableau", "Excel",
  "Spring Boot", "Hibernate", "Bootstrap", "Tailwind CSS", "Next.js",
  "Django", "Flask", "PHP", "Linux", "Agile", "Jira"
];

export function extractSkills(resumeText) {
  if (!resumeText || typeof resumeText !== "string") {
    return [];
  }

  const normalizedText = resumeText.toLowerCase();

  return skillDatabase.filter((skill) => {
    const escapedSkill = skill.toLowerCase().replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    const pattern = new RegExp(
      `(^|[^a-z0-9+#.])${escapedSkill}($|[^a-z0-9+#.])`,
      "i"
    );

    return pattern.test(normalizedText);
  });
}

export function compareSkills(resumeSkills = [], profileSkills = []) {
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
    matchCount: [...resumeSet].filter(
      (skill) => profileSet.has(skill)
    ).length
  };
}

function cleanText(value = "") {
  return String(value)
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&#39;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function getExperienceYears(value = "") {
  const text = String(value).toLowerCase();

  if (/\bfresher\b|\bno experience\b|\bno work experience\b/.test(text)) {
    return 0;
  }

  const years = text.match(/(\d+(?:\.\d+)?)\s*\+?\s*years?/);
  if (years) return Number(years[1]);

  const months = text.match(/(\d+)\s*\+?\s*months?/);
  if (months) return Number(months[1]) / 12;

  return null;
}

function getRequiredExperience(text) {
  const patterns = [
    /(?:minimum|min\.?|at least|more than|over)\s*(\d+(?:\.\d+)?)\s*\+?\s*years?/i,
    /(\d+(?:\.\d+)?)\s*\+?\s*years?\s+of\s+(?:relevant\s+)?experience/i,
    /experience\s+of\s+(\d+(?:\.\d+)?)\s*\+?\s*years?/i
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return Number(match[1]);
  }

  return null;
}

function getSeniority(title = "") {
  const text = title.toLowerCase();

  if (/\b(intern|internship)\b/.test(text)) return "intern";
  if (/\b(principal|director|head of|vice president|vp)\b/.test(text)) return "senior";
  if (/\b(lead|staff|manager|senior|sr\.?)\b/.test(text)) return "senior";
  if (/\b(mid[- ]level|mid level)\b/.test(text)) return "mid";
  if (/\b(junior|jr\.?|entry[- ]level|graduate|trainee|associate)\b/.test(text)) return "entry";

  return null;
}

function getCandidateSeniority(years) {
  if (years === null) return null;
  if (years === 0) return "entry";
  if (years < 2) return "entry";
  if (years < 5) return "mid";
  return "senior";
}

function getInterestMatch(title, interests = []) {
  if (!interests.length) return null;

  const jobTitle = title.toLowerCase();

  const aliases = {
    "full stack developer": ["full stack", "fullstack"],
    "frontend developer": ["frontend", "front-end", "front end"],
    "backend developer": ["backend", "back-end", "back end"],
    "java developer": ["java developer", "java engineer"],
    "python developer": ["python developer", "python engineer"],
    "software engineer": ["software engineer", "software developer"],
    "data analyst": ["data analyst", "business analyst"],
    "data scientist": ["data scientist"],
    "machine learning engineer": ["machine learning", "ml engineer"],
    "ai engineer": ["ai engineer", "artificial intelligence"],
    "devops engineer": ["devops"],
    "cloud engineer": ["cloud engineer"],
    "cybersecurity engineer": ["cybersecurity", "security engineer"],
    "mobile app developer": ["mobile developer", "android developer", "ios developer"],
    "ui/ux designer": ["ui designer", "ux designer", "product designer"]
  };

  for (const interest of interests) {
    const normalizedInterest = interest.toLowerCase().trim();
    const terms = aliases[normalizedInterest] || [normalizedInterest];

    if (terms.some((term) => jobTitle.includes(term))) {
      return 100;
    }
  }

  return 0;
}

function getSkillMatch(jobText, candidateSkills) {
  const detectedSkills = extractSkills(jobText);

  if (!detectedSkills.length) return null;

  const candidateSet = new Set(
    candidateSkills.map((skill) => skill.toLowerCase().trim())
  );

  const matchedSkills = detectedSkills.filter((skill) =>
    candidateSet.has(skill.toLowerCase())
  );

  const missingSkills = detectedSkills.filter(
    (skill) => !candidateSet.has(skill.toLowerCase())
  );

  return {
    score: Math.round((matchedSkills.length / detectedSkills.length) * 100),
    matchedSkills,
    missingSkills,
    totalRequiredSkills: detectedSkills.length
  };
}

// Overall job recommendation matching
export function matchJobToCandidate(job, candidateProfile = {}) {
  if (!job || typeof job !== "object") {
    return null;
  }

  const candidateSkills = [
    ...(candidateProfile.skills || []),
    ...(candidateProfile.resumeSkills || [])
  ]
    .filter((skill) => typeof skill === "string")
    .map((skill) => skill.trim())
    .filter(Boolean);

  const uniqueSkills = [...new Set(
    candidateSkills.map((skill) => skill.toLowerCase())
  )];

  const jobTitle = cleanText(job.title || "");
  const jobDescription = cleanText(job.description || "");
  const jobText = `${jobTitle} ${jobDescription}`;

  const skillResult = getSkillMatch(jobText, uniqueSkills);

  const interests = Array.isArray(candidateProfile.careerInterests)
    ? candidateProfile.careerInterests
    : [];

  const interestScore = getInterestMatch(jobTitle, interests);

  const candidateYears = getExperienceYears(
    candidateProfile.experience || ""
  );

  const requiredYears = getRequiredExperience(jobDescription);

  let experienceScore = null;

  if (candidateYears !== null && requiredYears !== null) {
    experienceScore = candidateYears >= requiredYears ? 100 : 0;
  }

  const jobSeniority = getSeniority(jobTitle);
  const candidateSeniority = getCandidateSeniority(candidateYears);

  let seniorityScore = null;

  if (jobSeniority && candidateSeniority) {
    if (jobSeniority === candidateSeniority) {
      seniorityScore = 100;
    } else if (
      jobSeniority === "mid" &&
      candidateSeniority === "entry"
    ) {
      seniorityScore = 50;
    } else {
      seniorityScore = 0;
    }
  }

  // Only use factors for which we have enough information.
  const factors = [];

  if (skillResult) {
    factors.push({
      name: "Skills",
      score: skillResult.score,
      weight: 50
    });
  }

  if (interestScore !== null) {
    factors.push({
      name: "Career interest",
      score: interestScore,
      weight: 25
    });
  }

  if (experienceScore !== null) {
    factors.push({
      name: "Experience",
      score: experienceScore,
      weight: 15
    });
  }

  if (seniorityScore !== null) {
    factors.push({
      name: "Seniority",
      score: seniorityScore,
      weight: 10
    });
  }

  if (!skillResult) {
  return {
    matchPercentage: null,
    matchedSkills: [],
    missingSkills: [],
    totalRequiredSkills: 0,
    matchMessage:
      "Not enough technical skill information in this job description to calculate a reliable match.",
    matchFactors: interestScore !== null
      ? [{ name: "Career interest", score: interestScore }]
      : []
  };
}

  const totalWeight = factors.reduce(
    (total, factor) => total + factor.weight,
    0
  );

  const matchPercentage = Math.round(
    factors.reduce(
      (total, factor) => total + factor.score * factor.weight,
      0
    ) / totalWeight
  );

  return {
    matchPercentage,
    matchedSkills: skillResult?.matchedSkills || [],
    missingSkills: skillResult?.missingSkills || [],
    totalRequiredSkills: skillResult?.totalRequiredSkills || 0,
    matchMessage: "Estimated match based on available profile and job information.",
    matchFactors: factors.map(({ name, score }) => ({
      name,
      score
    }))
  };
}
