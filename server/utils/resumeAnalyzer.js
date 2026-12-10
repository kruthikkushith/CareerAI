const skillDatabase = [
  "JavaScript", "TypeScript", "Java", "Python", "C", "C++", "C#",
  "HTML", "CSS", "React", "Angular", "Vue", "Node.js", "Express.js",
  "MongoDB", "MySQL", "PostgreSQL", "SQL", "Firebase", "REST API",
  "Docker", "Kubernetes", "AWS", "Azure",
  "Machine Learning", "Deep Learning", "Artificial Intelligence",
  "Data Science", "Data Analysis", "Pandas", "NumPy", "TensorFlow",
  "PyTorch", "Scikit-learn", "OpenCV", "Power BI", "Tableau",
  "Spring Boot", "Hibernate", "Bootstrap", "Tailwind CSS", "Next.js",
  "Django", "Flask", "PHP", "Linux"
];

const genericSkills = ["Git", "GitHub", "Excel", "Agile", "Jira"];
const technicalSkills = skillDatabase.filter(
  (skill) => !genericSkills.includes(skill)
);

const skillAliases = {
  JavaScript: ["java script", "javascript"],
  TypeScript: ["type script", "typescript"],
  React: ["react.js", "reactjs"],
  "Node.js": ["node", "node js", "nodejs"],
  "Express.js": ["express", "express js", "expressjs"],
  MongoDB: ["mongo db"],
  MySQL: ["my sql"],
  PostgreSQL: ["postgres", "postgres sql"],
  "Spring Boot": ["springboot"],
  "Next.js": ["nextjs", "next js"],
  "REST API": ["restful api", "rest apis", "rest api"],
  "Machine Learning": ["machine-learning"],
  "Artificial Intelligence": ["artificial intelligence"],
  "Scikit-learn": ["sklearn", "scikit learn"],
  "Power BI": ["powerbi"],
  "Tailwind CSS": ["tailwind"]
};

function normalizeSkill(skill = "") {
  const value = String(skill).toLowerCase().trim();
  for (const [canonical, aliases] of Object.entries(skillAliases)) {
    if (value === canonical.toLowerCase() || aliases.includes(value)) {
      return canonical;
    }
  }
  return value;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchesSkill(text, skill) {
  const terms = [skill, ...(skillAliases[skill] || [])];
  return terms.some((term) => {
    const pattern = new RegExp(
      `(^|[^a-z0-9+#])${escapeRegex(term.toLowerCase())}($|[^a-z0-9+#])`,
      "i"
    );
    return pattern.test(text);
  });
}

export function extractSkills(resumeText) {
  if (!resumeText || typeof resumeText !== "string") return [];
  const normalizedText = resumeText.toLowerCase();
  return skillDatabase.filter((skill) => matchesSkill(normalizedText, skill));
}

export function compareSkills(resumeSkills = [], profileSkills = []) {
  const resumeSet = new Set(resumeSkills.map(normalizeSkill));
  const profileSet = new Set(profileSkills.map(normalizeSkill));
  return {
    resumeSkills,
    profileSkills,
    missingFromProfile: [...resumeSet].filter((skill) => !profileSet.has(skill)),
    missingFromResume: [...profileSet].filter((skill) => !resumeSet.has(skill)),
    matchCount: [...resumeSet].filter((skill) => profileSet.has(skill)).length
  };
}

function cleanText(value = "") {
  return String(value)
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&#39;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/&#x27;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function getExperienceYears(value = "") {
  const text = String(value).toLowerCase().trim();
  if (
    /\bintern(ship)?\b|\bfresher\b|\bno experience\b|\bno work experience\b|\bno prior experience\b|\bwithout experience\b|\brecent graduate\b|\bfresh graduate\b|\bnew graduate\b/.test(text)
  ) return 0;

  const years = text.match(/(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)/);
  if (years) return Number(years[1]);

  const months = text.match(/(\d+)\s*\+?\s*months?/);
  if (months) return Number(months[1]) / 12;

  return null;
}

function getRequiredExperience(text = "") {
  const normalized = String(text).toLowerCase();

  const rangeMatch = normalized.match(
    /\b(\d+(?:\.\d+)?)\s*(?:-|–|—|to)\s*(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)\b/
  );
  if (rangeMatch) return Number(rangeMatch[1]);

  if (
    /\b(up to|at most|maximum|max\.?|less than|under)\s*\d+(?:\.\d+)?\s*(?:years?|yrs?)\b/.test(normalized)
  ) return 0;

  const patterns = [
    /\b(?:minimum|min\.?|at least)\s*(?:of\s*)?(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)\b/i,
    /\b(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)\s+of\s+(?:relevant\s+)?experience\b/i,
    /\bexperience\s+of\s+(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)\b/i
  ];

  for (const pattern of patterns) {
    const match = normalized.match(pattern);
    if (match) return Number(match[1]);
  }
  return null;
}

function getSeniority(title = "", description = "") {
  const text = title.toLowerCase();

  if (/\b(intern|internship)\b/.test(text)) return "intern";
  if (/\b(principal|director|head of|vice president|vp|staff|distinguished)\b/.test(text)) return "senior";
  if (/\b(lead|manager|senior|sr\.?)\b/.test(text)) return "senior";
  if (/\b(mid[- ]level|intermediate|engineer\s*(?:ii|2)|developer\s*(?:ii|2))\b/.test(text)) return "mid";

  // Numbered level-I roles are commonly the first professional level.
  if (/\b(?:engineer|developer|software engineer|software developer)\s*(?:i|1)\b/.test(text)) return "entry";
  if (/\b(junior|jr\.?|entry[- ]level|graduate|trainee|associate|early career|new grad)\b/.test(text)) return "entry";

  const requiredYears = getRequiredExperience(description);
  if (requiredYears !== null) {
    if (requiredYears >= 5) return "senior";
    if (requiredYears >= 2) return "mid";
    return "entry";
  }
  return "unknown";
}

function getCandidateSeniority(years, experience = "") {
  const text = String(experience).toLowerCase();
  if (/\bintern(ship)?\b/.test(text)) return "intern";
  if (/\bfresher\b|\bno experience\b|\bno work experience\b|\bno prior experience\b/.test(text)) return "entry";
  if (years === null) return "unknown";
  if (years < 2) return "entry";
  if (years < 5) return "mid";
  return "senior";
}

function isNonTechnicalJob(title = "") {
  const text = title.toLowerCase();
  const excludedPatterns = [
    /\b(sales|business development|account executive|account manager|sales development)\b/,
    /\b(customer success|customer support|customer service|technical support|help ?desk)\b/,
    /\b(recruiter|recruitment|talent acquisition|human resources|hr specialist|people partner)\b/,
    /\b(marketing|public relations|communications|content writer|technical writer)\b/,
    /\b(accountant|accounting|finance|financial analyst|corporate development)\b/,
    /\b(legal counsel|lawyer|attorney|procurement|administrative assistant)\b/,
    /\b(product designer|ux designer|ui designer|visual designer|graphic designer)\b/,
    /\b(project manager|program manager|product manager|revenue operations)\b/
  ];
  return excludedPatterns.some((pattern) => pattern.test(text));
}

function isTechnicalJob(title = "") {
  const text = title.toLowerCase();
  const technicalPatterns = [
    /\b(software engineer|software developer|software development)\b/,
    /\b(engineer|engineering|developer|programmer)\b/,
    /\b(data scientist|data analyst|data engineer|analytics engineer)\b/,
    /\b(machine learning|artificial intelligence|ai engineer|ml engineer)\b/,
    /\b(devops|site reliability| sre |cloud engineer|platform engineer)\b/,
    /\b(cybersecurity|security engineer|application security)\b/,
    /\b(frontend|front-end|backend|back-end|full stack|fullstack)\b/,
    /\b(qa engineer|quality assurance engineer|test engineer|automation engineer)\b/,
    /\b(technical architect|solutions architect|solution engineer|systems engineer)\b/,
    /\b(database administrator|database engineer|network engineer)\b/,
    /\b(intern|internship|trainee)\b/
  ];
  return technicalPatterns.some((pattern) => pattern.test(text));
}

function isFresherFriendly(title = "", requiredYears = null, seniority = "unknown") {
  const text = title.toLowerCase();
  if (/\b(intern|internship|graduate|trainee|junior|jr\.?|entry[- ]level|early career|new grad)\b/.test(text)) {
    return true;
  }
  if (/\b(?:engineer|developer)\s*(?:i|1)\b/.test(text)) return true;
  return requiredYears !== null && requiredYears <= 1 && seniority !== "senior";
}

function getInterestMatch(title, interests = []) {
  if (!interests.length) return null;
  const jobTitle = title.toLowerCase();
  const aliases = {
    "full stack": ["full stack", "fullstack"],
    "full stack developer": ["full stack", "fullstack"],
    frontend: ["frontend", "front-end", "front end"],
    "frontend developer": ["frontend", "front-end", "front end"],
    backend: ["backend", "back-end", "back end"],
    "backend developer": ["backend", "back-end", "back end"],
    "java": ["java"],
    "python": ["python"],
    "software engineer": ["software engineer", "software developer"],
    "data analyst": ["data analyst", "analytics engineer"],
    "data scientist": ["data scientist"],
    "machine learning": ["machine learning", "ml engineer"],
    "ml engineer": ["machine learning", "ml engineer"],
    "ai engineer": ["ai engineer", "artificial intelligence"],
    "devops": ["devops", "site reliability"],
    "cloud": ["cloud", "platform engineer"],
    "cybersecurity": ["cybersecurity", "security engineer"],
    "mobile app": ["mobile developer", "android developer", "ios developer"]
  };

  for (const interest of interests) {
    const normalized = String(interest).toLowerCase().trim();
    const terms = aliases[normalized] || [normalized];
    if (terms.some((term) => jobTitle.includes(term))) return 100;
  }
  return 0;
}

function getSkillMatch(jobText, candidateSkills) {
  const detectedSkills = extractSkills(jobText).filter((skill) =>
    technicalSkills.includes(skill)
  );
  if (!detectedSkills.length) return null;

  const candidateSet = new Set(candidateSkills.map(normalizeSkill));
  const matchedSkills = detectedSkills.filter((skill) => candidateSet.has(normalizeSkill(skill)));
  const missingSkills = detectedSkills.filter((skill) => !candidateSet.has(normalizeSkill(skill)));

  // A description naming only one technology is weaker evidence than a
  // description listing several concrete technical requirements.
  const evidenceCoverage = Math.min(detectedSkills.length / 4, 1);
  const rawSkillScore = (matchedSkills.length / detectedSkills.length) * 100;
  const score = Math.round(rawSkillScore * evidenceCoverage);

  return {
    score,
    matchedSkills,
    missingSkills,
    totalRequiredSkills: detectedSkills.length
  };
}

export function matchJobToCandidate(job, candidateProfile = {}) {
  if (!job || typeof job !== "object") return null;

  const candidateSkills = [
    ...(Array.isArray(candidateProfile.skills) ? candidateProfile.skills : []),
    ...(Array.isArray(candidateProfile.resumeSkills) ? candidateProfile.resumeSkills : [])
  ]
    .filter((skill) => typeof skill === "string")
    .map((skill) => skill.trim())
    .filter(Boolean);

  const uniqueSkills = [...new Set(candidateSkills.map(normalizeSkill))];
  const jobTitle = cleanText(job.title || "");
  const jobDescription = cleanText(job.description || "");
  const jobText = `${jobTitle} ${jobDescription}`;
  const interests = Array.isArray(candidateProfile.careerInterests)
    ? candidateProfile.careerInterests
    : [];

  if (isNonTechnicalJob(jobTitle) || !isTechnicalJob(jobTitle)) {
    return {
      matchPercentage: null,
      matchedSkills: [],
      missingSkills: [],
      totalRequiredSkills: 0,
      jobSeniority: "unknown",
      candidateSeniority: "unknown",
      requiredYears: null,
      fresherFriendly: false,
      matchMessage: "This role is outside the supported technical job categories.",
      matchFactors: []
    };
  }

  const skillResult = getSkillMatch(jobText, uniqueSkills);
  const interestScore = getInterestMatch(jobTitle, interests);
  const candidateYears = getExperienceYears(candidateProfile.experience || "");
  const requiredYears = getRequiredExperience(jobDescription);
  const jobSeniority = getSeniority(jobTitle, jobDescription);
  const candidateSeniority = getCandidateSeniority(candidateYears, candidateProfile.experience || "");
  const fresherFriendly = isFresherFriendly(jobTitle, requiredYears, jobSeniority);

  if (!skillResult) {
    return {
      matchPercentage: null,
      matchedSkills: [],
      missingSkills: [],
      totalRequiredSkills: 0,
      jobSeniority,
      candidateSeniority,
      requiredYears,
      fresherFriendly,
      matchMessage: "This listing does not contain enough identifiable technical skill requirements to calculate a reliable match.",
      matchFactors: []
    };
  }


  let experienceScore = null;

if (candidateYears !== null && requiredYears !== null) {
  experienceScore =
    requiredYears === 0
      ? 100
      : Math.round(Math.min(candidateYears / requiredYears, 1) * 100);
}

  const seniorityScores = {
    intern: { intern: 100, entry: 90, mid: 30, senior: 0 },
    entry: { intern: 90, entry: 100, mid: 40, senior: 5 },
    mid: { intern: 40, entry: 60, mid: 100, senior: 50 },
    senior: { intern: 20, entry: 40, mid: 70, senior: 100 }
  };

  const seniorityScore =
    jobSeniority !== "unknown" && candidateSeniority !== "unknown"
      ? seniorityScores[candidateSeniority]?.[jobSeniority] ?? null
      : null;

  // Only score factors for which candidate/job information is available.
  const factors = [
    { name: "Required skills", score: skillResult.score, weight: 70 }
  ];

  if (interestScore !== null) {
    factors.push({
      name: "Career interest",
      score: interestScore,
      weight: 10
    });
  }

  if (experienceScore !== null) {
    factors.push({
      name: "Experience",
      score: experienceScore,
      weight: 10
    });
  }

  if (seniorityScore !== null) {
    factors.push({
      name: "Seniority",
      score: seniorityScore,
      weight: 10
    });
  }

  const availableWeight = factors.reduce(
    (sum, factor) => sum + factor.weight,
    0
  );

  let matchPercentage = Math.round(
    factors.reduce(
      (sum, factor) => sum + factor.score * factor.weight,
      0
    ) / availableWeight
  );

  // A role with no overlapping required skills must never appear as a strong match.
  if (skillResult.matchedSkills.length === 0) {
    matchPercentage = Math.min(matchPercentage, 20);
  }

  // Keep the existing protection against unsuitable seniority levels.
  if (candidateSeniority === "intern" || candidateSeniority === "entry") {
    if (jobSeniority === "senior") {
      matchPercentage = Math.min(matchPercentage, 25);
    } else if (jobSeniority === "mid") {
      matchPercentage = Math.min(matchPercentage, 50);
    }
  }


  let matchMessage =
    "Estimated match based primarily on overlapping technical requirements, then career interest, experience and seniority.";
  if (skillResult.matchedSkills.length === 0) {
    matchMessage = "No required technical skills from this listing matched your profile; this is a low-confidence, low-suitability match.";
  } else if (candidateYears !== null && requiredYears !== null && candidateYears < requiredYears) {
    matchMessage = "Your skills overlap with this role, but its stated experience requirement is above your current experience.";
  } else if (jobSeniority === "senior" && (candidateSeniority === "intern" || candidateSeniority === "entry")) {
    matchMessage = "Your skills overlap with this role, but it is a senior-level position and is not a suitable fresher target.";
  }

  return {
    matchPercentage,
    matchedSkills: skillResult.matchedSkills,
    missingSkills: skillResult.missingSkills,
    totalRequiredSkills: skillResult.totalRequiredSkills,
    jobSeniority,
    candidateSeniority,
    requiredYears,
    fresherFriendly,
    matchMessage,
    matchFactors: factors.map(({ name, score }) => ({ name, score }))
  };
}
