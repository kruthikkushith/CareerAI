
import jobSources from "../config/jobSources.js";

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

  return (data.jobs || []).map((job) => ({
    id: `greenhouse-${source.boardToken}-${job.id}`,
    source: "Greenhouse",
    company: source.company,
    title: job.title || "Untitled position",
    location: job.location?.name || "Not specified",
    description: job.content || "",
    jobUrl: job.absolute_url || "",
    applicationUrl: job.absolute_url || "",
    updatedAt: job.updated_at || null,
  }));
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

  return (data || []).map((job) => ({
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
  }));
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
