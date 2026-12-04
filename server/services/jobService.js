
import jobSources from "../config/jobSources.js";

// Classify job location and applicant eligibility
function classifyJobLocation(location = "", description = "") {
  const locationText = String(location).toLowerCase();
  const descriptionText = String(description).toLowerCase();

  const remote =
    /\bremote\b|\bwork from home\b|\bwork remotely\b|\bdistributed\b/i.test(
      locationText
    ) ||
    /\bremote\b|\bwork from home\b|\bwork remotely\b/i.test(
      descriptionText
    );

  const indiaLocations = [
    "india", "bengaluru", "bangalore", "mumbai", "pune",
    "hyderabad", "chennai", "delhi", "new delhi", "noida",
    "gurugram", "gurgaon", "kolkata", "kochi", "cochin",
    "thiruvananthapuram", "ahmedabad", "jaipur", "indore",
    "bhopal", "lucknow", "chandigarh", "mysuru", "mysore",
    "mangalore", "mangaluru", "davanagere", "hubli", "hubballi",
    "karnataka", "maharashtra", "telangana", "tamil nadu",
    "kerala", "andhra pradesh", "uttar pradesh", "west bengal",
    "gujarat", "rajasthan", "madhya pradesh", "haryana",
  ];

  const indiaLocationSegments = locationText
    .split(/[;|]/)
    .map((segment) => segment.trim())
    .filter((segment) =>
      indiaLocations.some((place) => segment.includes(place))
    );

  const indiaMentionedInLocation = indiaLocationSegments.length > 0;

  const indiaBasedLocation = indiaLocationSegments.some(
    (segment) => !/\bremote\b/i.test(segment)
  );

  const indiaEligibilityMentioned =
    /\b(india-based|based in india|located in india|within india|anywhere in india|india only|applicants in india|candidates in india|employees in india|work from india|must be in india|residing in india|reside in india|eligible to work in india|authorized to work in india)\b/i.test(
      descriptionText
    );

  const worldwideEligibility =
    /\b(worldwide|work from anywhere|anywhere in the world|globally|global remote|any country|all countries|location independent)\b/i.test(
      descriptionText
    ) ||
    /\b(worldwide|work from anywhere|anywhere in the world|global remote|any country)\b/i.test(
      locationText
    );

  const internationalCountries = [
    "canada", "united states", "usa", "u.s.a.",
    "united kingdom", "uk", "poland", "germany",
    "france", "ireland", "australia", "new zealand",
    "singapore", "japan", "netherlands", "spain",
    "italy", "sweden", "switzerland", "portugal",
    "brazil", "mexico", "israel", "romania",
    "czech republic", "south africa",
  ];

  const internationalLocationMentioned = internationalCountries.some(
    (country) => {
      const escaped = country.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return new RegExp(`\\b${escaped}\\b`, "i").test(locationText);
    }
  );

  if (indiaBasedLocation) {
    return {
      locationCategory: "india",
      locationEligibility: "India-based job",
      locationPriority: 4,
    };
  }

  if (indiaMentionedInLocation || (remote && indiaEligibilityMentioned)) {
    return {
      locationCategory: "remote_india",
      locationEligibility: "Remote - India eligible",
      locationPriority: 3,
    };
  }

  if (remote && internationalLocationMentioned) {
    return {
      locationCategory: "international_restricted",
      locationEligibility:
        "Remote - specified countries; India eligibility not confirmed",
      locationPriority: 0,
    };
  }

  if (remote && worldwideEligibility) {
    return {
      locationCategory: "remote_worldwide",
      locationEligibility: "Worldwide remote - verify eligibility",
      locationPriority: 2,
    };
  }

  if (remote) {
    return {
      locationCategory: "unknown",
      locationEligibility: "Remote - country eligibility not specified",
      locationPriority: 1,
    };
  }

  if (locationText && locationText !== "not specified") {
    return {
      locationCategory: "international_restricted",
      locationEligibility: "Location-specific - check applicant eligibility",
      locationPriority: 0,
    };
  }

  return {
    locationCategory: "unknown",
    locationEligibility: "Location eligibility not specified",
    locationPriority: 1,
  };
}

// Add location eligibility information to each job
function addLocationEligibility(job) {
  const locationInfo = classifyJobLocation(
    job.location,
    job.description
  );

  return {
    ...job,
    ...locationInfo,
  };
}

// Fetch jobs from one Greenhouse employer board
async function fetchGreenhouseJobs(source) {
  const url = `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(
    source.boardToken
  )}/jobs?content=true`;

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
    })
  );
}

// Fetch jobs from one Lever employer site
async function fetchLeverJobs(source) {
  const url = `https://api.lever.co/v0/postings/${encodeURIComponent(
    source.site
  )}?mode=json`;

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
      updatedAt: job.createdAt
        ? new Date(job.createdAt).toISOString()
        : null,
    })
  );
}

// Fetch jobs from one Ashby employer board
async function fetchAshbyJobs(source) {
  const url = `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(
    source.boardToken
  )}`;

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
        ...(job.secondaryLocations || []).map((item) => item.location),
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
        isRemote: Boolean(job.isRemote),
      });
    });
}

// Fetch jobs from every configured employer
export async function getAllJobs() {
  const jobs = [];
  const errors = [];

  const tasks = jobSources.map(async (source) => {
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

    throw new Error(
      `Invalid or incomplete job source configuration for ${source.company}`
    );
  });

  const results = await Promise.allSettled(tasks);

  results.forEach((result, index) => {
    const source = jobSources[index];

    if (result.status === "fulfilled") {
      jobs.push(...result.value);
    } else {
      errors.push({
        company: source.company,
        message: result.reason.message,
      });
    }
  });

  return {
    totalJobs: jobs.length,
    jobs,
    errors,
  };
}
