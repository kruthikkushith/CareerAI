
import jobSources from "../config/jobSources.js";
import JobControl from "../models/JobControl.js";

export function getJobSourceKey(source) {
  return `source:${source.platform}:${source.boardToken || source.site}`;
}

function classifyJobLocation(location = "", description = "", workplaceType = "", isRemote = false) {
  const locationText = String(location).toLowerCase();
  const descriptionText = String(description).toLowerCase();
  const workplaceText = String(workplaceType).toLowerCase();

  const remote =
    Boolean(isRemote) ||
    /\b(remote|work from home|work remotely|distributed)\b/i.test(locationText) ||
    /\b(remote|work from home|work remotely|distributed)\b/i.test(workplaceText) ||
    /\b(remote|work from home|work remotely)\b/i.test(descriptionText);

  const indiaLocations = [
    "india", "bengaluru", "bangalore", "mumbai", "pune", "hyderabad",
    "chennai", "delhi", "new delhi", "noida", "gurugram", "gurgaon",
    "kolkata", "kochi", "cochin", "thiruvananthapuram", "ahmedabad",
    "jaipur", "indore", "bhopal", "lucknow", "chandigarh", "mysuru",
    "mysore", "mangalore", "mangaluru", "davanagere", "hubli", "hubballi",
    "karnataka", "maharashtra", "telangana", "tamil nadu", "kerala",
    "andhra pradesh", "uttar pradesh", "west bengal", "gujarat",
    "rajasthan", "madhya pradesh", "haryana"
  ];

  const segments = locationText.split(/[;|,/]/).map((item) => item.trim()).filter(Boolean);

  const indiaMentionedInLocation = indiaLocations.some((place) =>
    segments.some((segment) => segment.includes(place))
  );

  const indiaBasedLocation = segments.some((segment) =>
    indiaLocations.some((place) => segment.includes(place)) &&
    !/\bremote\b/i.test(segment)
  );

  const indiaEligibilityMentioned =
    /\b(india[- ]based|based in india|located in india|within india|anywhere in india|india only|applicants in india|candidates in india|employees in india|work from india|must be in india|residing in india|reside in india|eligible to work in india|authorized to work in india|india payroll)\b/i.test(descriptionText);

  const worldwideEligibility =
    /\b(worldwide|work from anywhere|anywhere in the world|globally|global remote|any country|all countries|location independent)\b/i.test(descriptionText) ||
    /\b(worldwide|work from anywhere|anywhere in the world|global remote|any country)\b/i.test(locationText);

  const internationalCountries = [
    "canada", "united states", "usa", "u.s.a.", "united kingdom", "uk",
    "poland", "germany", "france", "ireland", "australia", "new zealand",
    "singapore", "japan", "netherlands", "spain", "italy", "sweden",
    "switzerland", "portugal", "brazil", "mexico", "israel", "romania",
    "czech republic", "south africa"
  ];

  const internationalLocationMentioned = internationalCountries.some((country) => {
    const escaped = country.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`\\b${escaped}\\b`, "i").test(locationText);
  });

  if (indiaBasedLocation) {
    return { locationCategory: "india", locationEligibility: "India-based job", locationPriority: 4 };
  }

  if (indiaMentionedInLocation || (remote && indiaEligibilityMentioned)) {
    return { locationCategory: "remote_india", locationEligibility: "Remote - India eligible", locationPriority: 3 };
  }

  if (remote && worldwideEligibility) {
    return { locationCategory: "remote_worldwide", locationEligibility: "Worldwide remote - verify eligibility", locationPriority: 2 };
  }

  if (remote && internationalLocationMentioned) {
    return {
      locationCategory: "international_restricted",
      locationEligibility: "Remote - specified countries; India eligibility not confirmed",
      locationPriority: 0
    };
  }

  if (remote) {
    return { locationCategory: "unknown", locationEligibility: "Remote - country eligibility not specified", locationPriority: 1 };
  }

  if (locationText && locationText !== "not specified") {
    return {
      locationCategory: "international_restricted",
      locationEligibility: "Location-specific - check applicant eligibility",
      locationPriority: 0
    };
  }

  return { locationCategory: "unknown", locationEligibility: "Location eligibility not specified", locationPriority: 1 };
}

function addLocationEligibility(job) {
  return {
    ...job,
    ...classifyJobLocation(
      job.location,
      job.description,
      job.workplaceType,
      job.isRemote
    )
  };
}

async function fetchGreenhouseJobs(source) {
  const url = `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(source.boardToken)}/jobs?content=true`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Greenhouse returned HTTP ${response.status}`);
  }

  const data = await response.json();

  return (data.jobs || []).map((job) =>
    addLocationEligibility({
      id: `greenhouse-${source.boardToken}-${job.id}`,
      source: "Greenhouse",
      company: source.company,
      title: job.title || "Untitled position",
      location: job.location?.name || "Not specified",
      description: job.content || "",
      jobUrl: job.absolute_url || "",
      applicationUrl: job.absolute_url || "",
      updatedAt: job.updated_at || null,
      workplaceType: "",
      isRemote: false
    })
  );
}

async function fetchLeverJobs(source) {
  const url = `https://api.lever.co/v0/postings/${encodeURIComponent(source.site)}?mode=json`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Lever returned HTTP ${response.status}`);
  }

  const data = await response.json();

  return (data || []).map((job) =>
    addLocationEligibility({
      id: `lever-${source.site}-${job.id}`,
      source: "Lever",
      company: source.company,
      title: job.text || "Untitled position",
      location: job.categories?.location || "Not specified",
      description: job.descriptionPlain || "",
      jobUrl: job.hostedUrl || "",
      applicationUrl: job.applyUrl || job.hostedUrl || "",
      updatedAt: job.createdAt ? new Date(job.createdAt).toISOString() : null,
      workplaceType: job.workplaceType || "",
      isRemote: Boolean(job.workplaceType && /remote/i.test(job.workplaceType))
    })
  );
}

async function fetchAshbyJobs(source) {
  const url = `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(source.boardToken)}`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Ashby returned HTTP ${response.status}`);
  }

  const data = await response.json();

  return (data.jobs || [])
    .filter((job) => job.isListed !== false)
    .map((job) => {
      const locations = [
        job.location,
        ...(job.secondaryLocations || []).map((item) => item.location)
      ].filter(Boolean);

      const location = locations.length
        ? [...new Set(locations)].join("; ")
        : "Not specified";

      return addLocationEligibility({
        id: `ashby-${source.boardToken}-${job.id}`,
        source: "Ashby",
        company: source.company,
        title: job.title || "Untitled position",
        location,
        description: job.descriptionPlain || "",
        jobUrl: job.jobUrl || "",
        applicationUrl: job.applyUrl || job.jobUrl || "",
        updatedAt: job.publishedAt || null,
        employmentType: job.employmentType || "",
        workplaceType: job.workplaceType || "",
        isRemote: Boolean(job.isRemote)
      });
    });
}

async function fetchSourceJobs(source) {
  if (!source.company) {
    throw new Error("Employer name is missing in jobSources.js");
  }

  if (source.platform === "Greenhouse" && source.boardToken) {
    return fetchGreenhouseJobs(source);
  }

  if (source.platform === "Lever" && source.site) {
    return fetchLeverJobs(source);
  }

  if (source.platform === "Ashby" && source.boardToken) {
    return fetchAshbyJobs(source);
  }

  throw new Error(`Invalid or incomplete job source configuration for ${source.company}`);
}

export async function getJobSourcesStatus() {
  const controls = await JobControl.find({ type: "SOURCE" }).lean();
  const controlMap = new Map(controls.map((control) => [control.key, control.enabled]));

  return jobSources.map((source) => ({
    key: getJobSourceKey(source),
    platform: source.platform,
    company: source.company,
    enabled: controlMap.get(getJobSourceKey(source)) ?? true
  }));
}

export async function getAllJobs({ includeDisabled = false } = {}) {
  const [controls, sourceStatuses] = await Promise.all([
    JobControl.find().lean(),
    getJobSourcesStatus()
  ]);

  const controlMap = new Map(
    controls.map((control) => [control.key, control.enabled])
  );

  const sourceStatusMap = new Map(
    sourceStatuses.map((source) => [source.key, source.enabled])
  );

  const jobs = [];
  const errors = [];

  const enabledSources = jobSources.filter((source) => {
    const key = getJobSourceKey(source);
    return includeDisabled || sourceStatusMap.get(key) !== false;
  });

  const results = await Promise.allSettled(
    enabledSources.map((source) => fetchSourceJobs(source))
  );

  results.forEach((result, index) => {
    const source = enabledSources[index];

    if (result.status === "rejected") {
      errors.push({
        company: source.company,
        message: result.reason?.message || "Unknown source error"
      });
      return;
    }

    const sourceEnabled =
      sourceStatusMap.get(getJobSourceKey(source)) !== false;

    result.value.forEach((job) => {
      const jobKey = `job:${job.id}`;
      const jobEnabled = controlMap.get(jobKey) ?? true;

      jobs.push({
        ...job,
        isEnabled: sourceEnabled && jobEnabled
      });
    });
  });

  const visibleJobs = includeDisabled
    ? jobs
    : jobs.filter((job) => job.isEnabled);

  return {
    totalJobs: visibleJobs.length,
    jobs: visibleJobs,
    errors
  };
}
