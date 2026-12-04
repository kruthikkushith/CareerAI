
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

const genericSkills = [
  "Git", "GitHub", "Excel", "Agile", "Jira"
];

const technicalSkills = skillDatabase.filter(
  (skill) => !genericSkills.includes(skill)
);

// Alternative names for commonly requested technical skills.
const skillAliases = {
  "JavaScript": ["java script"],
  "TypeScript": ["type script"],
  "React": ["react.js", "reactjs"],
  "Node.js": ["node", "node js", "nodejs"],
  "Express.js": ["express", "express js", "expressjs"],
  "MongoDB": ["mongo db"],
  "MySQL": ["my sql"],
  "PostgreSQL": ["postgres", "postgres sql"],
  "Spring Boot": ["springboot"],
  "Next.js": ["nextjs", "next js"],
  "REST API": ["restful api", "rest apis"],
  "Machine Learning": ["machine-learning", "ml"],
  "Artificial Intelligence": ["artificial intelligence", "ai"],
  "Scikit-learn": ["sklearn", "scikit learn"],
  "Power BI": ["powerbi"],
  "Tailwind CSS": ["tailwind"]
};

function normalizeSkill(skill = "") {
  const normalized = String(skill).toLowerCase().trim();

  for (const [canonical, aliases] of Object.entries(skillAliases)) {
    if (
      normalized === canonical.toLowerCase() ||
      aliases.includes(normalized)
    ) {
      return canonical;
    }
  }

  return normalized;
}

function matchesSkill(text, skill) {
  const terms = [
    skill,
    ...(skillAliases[skill] || [])
  ];

  return terms.some((term) => {
    const escapedTerm = term.toLowerCase().replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    const pattern = new RegExp(
      `(^|[^a-z0-9+#.])${escapedTerm}($|[^a-z0-9+#.])`,
      "i"
    );

    return pattern.test(text);
  });
}

export function extractSkills(resumeText) {
  if (!resumeText || typeof resumeText !== "string") {
    return [];
  }

  const normalizedText = resumeText.toLowerCase();

  return skillDatabase.filter((skill) =>
    matchesSkill(normalizedText, skill)
  );
}

export function compareSkills(resumeSkills = [], profileSkills = []) {
  const normalize = (skill) => normalizeSkill(skill);

  const resumeSet = new Set(resumeSkills.map(normalize));
  const profileSet = new Set(profileSkills.map(normalize));

  return {
    resumeSkills,
    profileSkills,
    missingFromProfile: [...resumeSet].filter(
      (skill) => !profileSet.has(skill)
    ),
    missingFromResume: [...profileSet].filter(
      (skill) => !resumeSet.has(skill)
    ),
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
  const text = String(value).toLowerCase().trim();

  if (
    /\bintern\b|\binternship\b|\bfresher\b|\bno experience\b|\bno work experience\b|\bno prior experience\b|\bwithout experience\b|\brecent graduate\b|\bfresh graduate\b|\bnew graduate\b/.test(text)
  ) {
    return 0;
  }

  const years = text.match(
    /(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)/
  );

  if (years) {
    return Number(years[1]);
  }

  const months = text.match(/(\d+)\s*\+?\s*months?/);

  if (months) {
    return Number(months[1]) / 12;
  }

  return null;
}

function getRequiredExperience(text = "") {
  const normalized = String(text).toLowerCase();

  // Ranges: 0-2 years, 1–3 years, 1 to 3 years.
  // The lower number represents the minimum experience.
  const rangeMatch = normalized.match(
    /\b(\d+(?:\.\d+)?)\s*(?:-|–|—|to)\s*(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)\b/
  );

  if (rangeMatch) {
    return Number(rangeMatch[1]);
  }

  // Maximum-only requirements generally allow freshers.
  if (
    /\b(up to|at most|maximum|max\.?|less than|under)\s*\d+(?:\.\d+)?\s*(?:years?|yrs?)\b/.test(normalized)
  ) {
    return 0;
  }

  const patterns = [
    /(?:minimum|min\.?|at least|more than|over)\s*(\d+(?:\.\d+)?)\s*\+?\s*years?/i,
    /(\d+(?:\.\d+)?)\s*\+?\s*years?\s+of\s+(?:relevant\s+)?experience/i,
    /experience\s+of\s+(\d+(?:\.\d+)?)\s*\+?\s*years?/i
  ];

  for (const pattern of patterns) {
    const match = normalized.match(pattern);

    if (match) {
      return Number(match[1]);
    }
  }

  return null;
}

function getSeniority(title = "", description = "") {
  const titleText = title.toLowerCase();

  if (/\b(intern|internship)\b/.test(titleText)) {
    return "intern";
  }

  if (
    /\b(principal|director|head of|vice president|vp|staff)\b/.test(titleText)
  ) {
    return "senior";
  }

  if (/\b(lead|manager|senior|sr\.?)\b/.test(titleText)) {
    return "senior";
  }

  if (/\b(mid[- ]level|intermediate)\b/.test(titleText)) {
    return "mid";
  }

  if (
    /\b(junior|jr\.?|entry[- ]level|graduate|trainee|associate)\b/.test(titleText)
  ) {
    return "entry";
  }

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

  if (/\bintern\b|\binternship\b/.test(text)) {
    return "intern";
  }

  if (
    /\bfresher\b|\bno experience\b|\bno work experience\b|\bno prior experience\b/.test(text)
  ) {
    return "entry";
  }

  if (years === null) return "unknown";
  if (years < 2) return "entry";
  if (years < 5) return "mid";

  return "senior";
}

function isNonTechnicalJob(title = "") {
  const text = title.toLowerCase();

  const unrelatedPatterns = [
    /\b(account executive|sales executive|sales representative)\b/,
    /\b(business development|business development representative)\b/,
    /\b(customer success|customer support|customer service)\b/,
    /\b(recruiter|recruitment|talent acquisition)\b/,
    /\b(marketing|public relations|communications)\b/,
    /\b(accountant|accounting|finance|financial analyst)\b/,
    /\b(legal counsel|lawyer|attorney)\b/,
    /\b(human resources|hr specialist)\b/
  ];

  return unrelatedPatterns.some((pattern) => pattern.test(text));
}

function isTechnicalJob(title = "") {
  const text = title.toLowerCase();

  const technicalPatterns = [
    /\b(engineer|engineering)\b/,
    /\b(developer|development)\b/,
    /\b(programmer|programming)\b/,
    /\b(software|technology|technical)\b/,
    /\b(data scientist|data analyst|data engineer)\b/,
    /\b(machine learning|artificial intelligence|ai engineer)\b/,
    /\b(devops|cybersecurity|cloud engineer)\b/,
    /\b(frontend|front-end|backend|back-end|full stack|fullstack)\b/,
    /\b(qa engineer|quality assurance|test engineer)\b/,
    /\b(ui designer|ux designer|ui\/ux|product designer)\b/,
    /\b(intern|internship|trainee)\b/
  ];

  return technicalPatterns.some((pattern) => pattern.test(text));
}

function isFresherFriendly(title = "", requiredYears = null) {
  const text = title.toLowerCase();

  const fresherTitlePatterns = [
    /\bintern(ship)?\b/,
    /\bgraduate\b/,
    /\btrainee\b/,
    /\bjunior\b/,
    /\bjr\.?\b/,
    /\bentry[- ]level\b/
  ];

  if (fresherTitlePatterns.some((pattern) => pattern.test(text))) {
    return true;
  }

  // A stated minimum of 0 or 1 years is suitable
  // for many early-career applicants.
  if (requiredYears !== null && requiredYears <= 1) {
    return true;
  }

  return false;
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
    "mobile app developer": [
      "mobile developer",
      "android developer",
      "ios developer"
    ],
    "ui/ux designer": [
      "ui designer",
      "ux designer",
      "ui/ux",
      "product designer"
    ]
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
  const detectedSkills = extractSkills(jobText).filter((skill) =>
    technicalSkills.includes(skill)
  );

  if (!detectedSkills.length) return null;

  const candidateSet = new Set(
    candidateSkills.map((skill) => normalizeSkill(skill))
  );

  const matchedSkills = detectedSkills.filter((skill) =>
    candidateSet.has(normalizeSkill(skill))
  );

  const missingSkills = detectedSkills.filter(
    (skill) => !candidateSet.has(normalizeSkill(skill))
  );

  const evidenceCoverage = Math.min(
    detectedSkills.length / 3,
    1
  );

  const rawSkillScore =
    (matchedSkills.length / detectedSkills.length) * 100;

  const adjustedSkillScore = Math.round(
    rawSkillScore * evidenceCoverage
  );

  return {
    score: adjustedSkillScore,
    matchedSkills,
    missingSkills,
    totalRequiredSkills: detectedSkills.length
  };
}

export function matchJobToCandidate(job, candidateProfile = {}) {
  if (!job || typeof job !== "object") {
    return null;
  }

  const candidateSkills = [
    ...(Array.isArray(candidateProfile.skills)
      ? candidateProfile.skills
      : []),
    ...(Array.isArray(candidateProfile.resumeSkills)
      ? candidateProfile.resumeSkills
      : [])
  ]
    .filter((skill) => typeof skill === "string")
    .map((skill) => skill.trim())
    .filter(Boolean);

  const uniqueSkills = [
    ...new Set(candidateSkills.map(normalizeSkill))
  ];

  const jobTitle = cleanText(job.title || "");
  const jobDescription = cleanText(job.description || "");
  const jobText = `${jobTitle} ${jobDescription}`;

  const interests = Array.isArray(candidateProfile.careerInterests)
    ? candidateProfile.careerInterests
    : [];

  // Exclude unrelated jobs from technical recommendations.
  if (isNonTechnicalJob(jobTitle) || !isTechnicalJob(jobTitle)) {
    return {
      matchPercentage: null,
      matchedSkills: [],
      missingSkills: [],
      totalRequiredSkills: 0,
      matchMessage:
        "This job does not match the technical career categories supported by your profile.",
      matchFactors: []
    };
  }

  const skillResult = getSkillMatch(jobText, uniqueSkills);
  const interestScore = getInterestMatch(jobTitle, interests);

  const candidateYears = getExperienceYears(
    candidateProfile.experience || ""
  );

  const requiredYears = getRequiredExperience(jobDescription);

  let experienceScore = null;

  if (candidateYears !== null && requiredYears !== null) {
    experienceScore = candidateYears >= requiredYears ? 100 : 0;
  }

  const jobSeniority = getSeniority(jobTitle, jobDescription);

  const candidateSeniority = getCandidateSeniority(
    candidateYears,
    candidateProfile.experience || ""
  );

  let seniorityScore = null;

  if (
    jobSeniority !== "unknown" &&
    candidateSeniority !== "unknown"
  ) {
    const seniorityScores = {
      intern: {
        intern: 100,
        entry: 90,
        mid: 30,
        senior: 0
      },
      entry: {
        intern: 90,
        entry: 100,
        mid: 40,
        senior: 5
      },
      mid: {
        intern: 40,
        entry: 60,
        mid: 100,
        senior: 50
      },
      senior: {
        intern: 20,
        entry: 40,
        mid: 70,
        senior: 100
      }
    };

    seniorityScore =
      seniorityScores[candidateSeniority]?.[jobSeniority] ?? null;
  }

  const fresherFriendly = isFresherFriendly(
    jobTitle,
    requiredYears
  );

  // Do not calculate a match without technical skill evidence.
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
      matchMessage:
        "Not enough technical skill information in this job description to calculate a reliable match.",
      matchFactors: []
    };
  }

  const factors = [
    {
      name: "Skills",
      score: skillResult.score,
      weight: 50
    },
    {
      name:
        interestScore === null
          ? "Career interest (not set)"
          : "Career interest",
      score: interestScore ?? 50,
      weight: 20
    },
    {
      name:
        experienceScore === null
          ? "Experience (not specified)"
          : "Experience",
      score: experienceScore ?? 50,
      weight: 10
    },
    {
      name:
        seniorityScore === null
          ? "Seniority (not specified)"
          : "Seniority",
      score: seniorityScore ?? 50,
      weight: 20
    }
  ];

  let matchPercentage = Math.round(
    factors.reduce(
      (total, factor) => total + factor.score * factor.weight,
      0
    ) / 100
  );

  // Keep senior technical jobs visible, but cap their scores
  // for interns and freshers.
  if (
    candidateSeniority === "intern" ||
    candidateSeniority === "entry"
  ) {
    if (jobSeniority === "senior") {
      matchPercentage = Math.min(matchPercentage, 30);
    } else if (jobSeniority === "mid") {
      matchPercentage = Math.min(matchPercentage, 55);
    }
  }

  // Explicit experience requirements affect suitability.
  if (
    candidateYears !== null &&
    requiredYears !== null &&
    candidateYears < requiredYears
  ) {
    const experienceCap =
      candidateSeniority === "intern" ||
      candidateSeniority === "entry"
        ? requiredYears >= 5
          ? 20
          : 45
        : 60;

    matchPercentage = Math.min(matchPercentage, experienceCap);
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
    matchMessage:
      "Estimated match based on technical skills, career interests, experience and seniority. Senior and experience-ineligible roles receive lower scores for early-career candidates.",
    matchFactors: factors.map(({ name, score }) => ({
      name,
      score
    }))
  };
}
