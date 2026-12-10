
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminDashboard.css";

import { API_URL } from "../../config/api.js";
const JOBS_PER_PAGE = 10;

function getToken() {
  return (
    localStorage.getItem("careerai_token") ||
    sessionStorage.getItem("careerai_token")
  );
}

async function adminRequest(path, options = {}) {
  const token = getToken();

  if (!token) {
    throw new Error("Admin session expired. Please log in again.");
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (response.status === 401 || response.status === 403) {
    throw new Error(data.message || "You are not authorized.");
  }

  if (!response.ok || data.success === false) {
    throw new Error(data.message || "Request failed.");
  }

  return data;
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function AdminDashboard() {
  const navigate = useNavigate();

  const [dashboard, setDashboard] = useState(null);
  const [users, setUsers] = useState([]);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [loadingDashboard, setLoadingDashboard] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(true);

  const [pageError, setPageError] = useState("");
  const [usersError, setUsersError] = useState("");
  const [notice, setNotice] = useState("");

  const [updatingUserId, setUpdatingUserId] = useState("");

  // Job management state
  const [jobs, setJobs] = useState([]);
  const [jobSources, setJobSources] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [loadingSources, setLoadingSources] = useState(true);
  const [jobsError, setJobsError] = useState("");
  const [sourcesError, setSourcesError] = useState("");
  const [jobNotice, setJobNotice] = useState("");

  const [jobSearchInput, setJobSearchInput] = useState("");
  const [jobStatusFilter, setJobStatusFilter] = useState("ALL");
  const [jobSourceFilter, setJobSourceFilter] = useState("ALL");
  const [jobPage, setJobPage] = useState(1);

  const [updatingJobId, setUpdatingJobId] = useState("");
  const [updatingSourceKey, setUpdatingSourceKey] = useState("");

  const handleLogout = () => {
    localStorage.removeItem("careerai_token");
    localStorage.removeItem("careerai_user");

    sessionStorage.removeItem("careerai_token");
    sessionStorage.removeItem("careerai_user");

    navigate("/login", { replace: true });
  };

  const loadDashboard = useCallback(async () => {
    setLoadingDashboard(true);
    setPageError("");

    try {
      const data = await adminRequest("/admin/dashboard");
      setDashboard(data);
    } catch (error) {
      setPageError(error.message);
    } finally {
      setLoadingDashboard(false);
    }
  }, []);

  const loadUsers = useCallback(async (page = 1, searchTerm = "") => {
    setLoadingUsers(true);
    setUsersError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
      });

      if (searchTerm.trim()) {
        params.set("search", searchTerm.trim());
      }

      const data = await adminRequest(
        `/admin/users?${params.toString()}`
      );

      setUsers(data.users || []);

      setPagination(
        data.pagination || {
          page,
          limit: 10,
          total: 0,
          totalPages: 1,
        }
      );
    } catch (error) {
      setUsersError(error.message);
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  // Load all jobs, including disabled jobs, for administration.
  const loadJobs = useCallback(async () => {
    setLoadingJobs(true);
    setJobsError("");

    try {
      const data = await adminRequest("/admin/jobs");
      setJobs(data.jobs || []);
    } catch (error) {
      setJobsError(error.message);
    } finally {
      setLoadingJobs(false);
    }
  }, []);

  // Load configured job sources.
  const loadJobSources = useCallback(async () => {
    setLoadingSources(true);
    setSourcesError("");

    try {
      const data = await adminRequest("/admin/job-sources");
      setJobSources(data.sources || []);
    } catch (error) {
      setSourcesError(error.message);
    } finally {
      setLoadingSources(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    loadUsers(1, "");
    loadJobs();
    loadJobSources();
  }, [loadDashboard, loadUsers, loadJobs, loadJobSources]);

  const submitSearch = (event) => {
    event.preventDefault();

    const nextSearch = searchInput.trim();

    setSearch(nextSearch);
    loadUsers(1, nextSearch);
  };

  const clearSearch = () => {
    setSearchInput("");
    setSearch("");
    loadUsers(1, "");
  };

  const changePage = (nextPage) => {
    if (nextPage < 1 || nextPage > pagination.totalPages) return;

    loadUsers(nextPage, search);
  };

  const toggleUserStatus = async (user) => {
    const nextStatus = !user.isActive;

    const confirmed = window.confirm(
      `${nextStatus ? "Activate" : "Deactivate"} ${user.name}'s account?`
    );

    if (!confirmed) return;

    setUpdatingUserId(user._id);
    setNotice("");
    setUsersError("");

    try {
      const data = await adminRequest(
        `/admin/users/${user._id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({
            isActive: nextStatus,
          }),
        }
      );

      setUsers((current) =>
        current.map((item) =>
          item._id === user._id
            ? { ...item, isActive: nextStatus }
            : item
        )
      );

      setNotice(
        data.message || "Account status updated successfully."
      );

      await loadDashboard();
    } catch (error) {
      setUsersError(error.message);
    } finally {
      setUpdatingUserId("");
    }
  };

  // Filter jobs locally so searching does not repeatedly call the API.
  const filteredJobs = useMemo(() => {
    const searchTerm = jobSearchInput.trim().toLowerCase();

    return jobs.filter((job) => {
      const matchesSearch =
        !searchTerm ||
        [
          job.title,
          job.company,
          job.location,
          job.source,
        ].some((value) =>
          String(value || "").toLowerCase().includes(searchTerm)
        );

      const matchesStatus =
        jobStatusFilter === "ALL" ||
        (jobStatusFilter === "ENABLED" && job.isEnabled !== false) ||
        (jobStatusFilter === "DISABLED" && job.isEnabled === false);

      const matchesSource =
        jobSourceFilter === "ALL" ||
        job.source === jobSourceFilter;

      return matchesSearch && matchesStatus && matchesSource;
    });
  }, [jobs, jobSearchInput, jobStatusFilter, jobSourceFilter]);

  const totalJobPages = Math.max(
    1,
    Math.ceil(filteredJobs.length / JOBS_PER_PAGE)
  );

  const currentJobs = filteredJobs.slice(
    (jobPage - 1) * JOBS_PER_PAGE,
    jobPage * JOBS_PER_PAGE
  );

  const totalEnabledJobs = jobs.filter(
    (job) => job.isEnabled !== false
  ).length;

  const totalDisabledJobs = jobs.length - totalEnabledJobs;

  const totalEnabledSources = jobSources.filter(
    (source) => source.enabled !== false
  ).length;

  const sourceOptions = [
    ...new Set(jobs.map((job) => job.source).filter(Boolean)),
  ];

  useEffect(() => {
    setJobPage(1);
  }, [jobSearchInput, jobStatusFilter, jobSourceFilter]);

  useEffect(() => {
    if (jobPage > totalJobPages) {
      setJobPage(totalJobPages);
    }
  }, [jobPage, totalJobPages]);

  // Enable or disable one individual job.
  const toggleJobStatus = async (job) => {
    const nextStatus = job.isEnabled === false;

    const confirmed = window.confirm(
      `${nextStatus ? "Enable" : "Disable"} "${job.title}" at ${job.company}?`
    );

    if (!confirmed) return;

    setUpdatingJobId(job.id);
    setJobNotice("");
    setJobsError("");

    try {
      const data = await adminRequest(
        `/admin/jobs/${encodeURIComponent(job.id)}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({
            enabled: nextStatus,
          }),
        }
      );

      setJobs((current) =>
        current.map((item) =>
          item.id === job.id
            ? { ...item, isEnabled: nextStatus }
            : item
        )
      );

      setJobNotice(
        data.message ||
          `Job ${nextStatus ? "enabled" : "disabled"} successfully.`
      );
    } catch (error) {
      setJobsError(error.message);
    } finally {
      setUpdatingJobId("");
    }
  };

  // Enable or disable a configured job source.
  const toggleSourceStatus = async (source) => {
    const nextStatus = source.enabled === false;

    const confirmed = window.confirm(
      `${nextStatus ? "Enable" : "Disable"} the ${source.company} (${source.platform}) job source?`
    );

    if (!confirmed) return;

    setUpdatingSourceKey(source.key);
    setJobNotice("");
    setSourcesError("");

    try {
      const data = await adminRequest(
        "/admin/job-sources/status",
        {
          method: "PATCH",
          body: JSON.stringify({
            key: source.key,
            enabled: nextStatus,
          }),
        }
      );

      setJobSources((current) =>
        current.map((item) =>
          item.key === source.key
            ? { ...item, enabled: nextStatus }
            : item
        )
      );

      setJobNotice(
        data.message ||
          `Job source ${nextStatus ? "enabled" : "disabled"} successfully.`
      );

      // Reload the jobs so their effective enabled status is current.
      await loadJobs();
    } catch (error) {
      setSourcesError(error.message);
    } finally {
      setUpdatingSourceKey("");
    }
  };

  const stats = dashboard?.stats;
  const applicationStatus = stats?.applicationStatus || {};
  const statusEntries = Object.entries(applicationStatus);

  return (
    <div className="admin-dashboard">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          Career<span>AI</span>
          <small>ADMIN PANEL</small>
        </div>

        <nav className="admin-navigation">
          <a className="active" href="#overview">Overview</a>
          <a href="#candidates">Users & Candidates</a>
          <a href="#jobs">Job Management</a>
          <a href="#analytics">Analytics</a>
          <a href="#activity">Recent Registrations</a>
        </nav>

        <div className="admin-sidebar-bottom">
          <p>CareerAI Administration</p>
          <button type="button" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <div>
            <p className="admin-eyebrow">
              CAREERAI CONTROL CENTER
            </p>
            <h1>Admin Dashboard</h1>
            <p>
              Monitor registered accounts and platform activity.
            </p>
          </div>

          <div className="admin-header-actions">
            <button
              type="button"
              className="admin-refresh-button"
              onClick={() => {
                loadDashboard();
                loadUsers(pagination.page, search);
                loadJobs();
                loadJobSources();
              }}
            >
              Refresh Data
            </button>

            <div className="admin-profile">
              <div className="admin-avatar">A</div>
              <div>
                <strong>Administrator</strong>
                <small>Admin Account</small>
              </div>
            </div>
          </div>
        </header>

        {pageError && (
          <div className="admin-alert admin-alert-error" role="alert">
            {pageError}
            <button type="button" onClick={loadDashboard}>
              Retry
            </button>
          </div>
        )}

        <section className="admin-welcome" id="overview">
          <div>
            <p>PLATFORM OVERVIEW</p>
            <h2>Welcome to your dashboard</h2>
            <span>
              Live information from your CareerAI database.
            </span>
          </div>

          <div className="admin-welcome-mark">CA</div>
        </section>

        <section className="admin-stats">
          <article className="admin-stat-card">
            <span>Total Candidates</span>
            <strong>
              {loadingDashboard ? "…" : stats?.totalCandidates ?? 0}
            </strong>
            <small>Registered candidate accounts</small>
          </article>

          <article className="admin-stat-card">
            <span>Active Candidates</span>
            <strong>
              {loadingDashboard ? "…" : stats?.activeCandidates ?? 0}
            </strong>
            <small>Accounts currently active</small>
          </article>

          <article className="admin-stat-card">
            <span>Total Applications</span>
            <strong>
              {loadingDashboard ? "…" : stats?.totalApplications ?? 0}
            </strong>
            <small>Applications tracked by candidates</small>
          </article>

          <article className="admin-stat-card">
            <span>Saved Jobs</span>
            <strong>
              {loadingDashboard ? "…" : stats?.totalSavedJobs ?? 0}
            </strong>
            <small>Jobs saved by candidates</small>
          </article>

          <article className="admin-stat-card">
            <span>Inactive Candidates</span>
            <strong>
              {loadingDashboard ? "…" : stats?.inactiveCandidates ?? 0}
            </strong>
            <small>Accounts currently deactivated</small>
          </article>

          <article className="admin-stat-card">
            <span>Admin Accounts</span>
            <strong>
              {loadingDashboard ? "…" : stats?.totalAdmins ?? 0}
            </strong>
            <small>Platform administrators</small>
          </article>
        </section>

        <section
          className="admin-panel admin-users-panel"
          id="candidates"
        >
          <div className="admin-panel-heading admin-users-heading">
            <div>
              <h2>User & Candidate Management</h2>
              <p>
                Search accounts and manage candidate access.
              </p>
            </div>

            <span className="admin-result-count">
              {pagination.total} account
              {pagination.total === 1 ? "" : "s"}
            </span>
          </div>

          <form
            className="admin-search-form"
            onSubmit={submitSearch}
          >
            <input
              type="search"
              value={searchInput}
              onChange={(event) =>
                setSearchInput(event.target.value)
              }
              placeholder="Search by candidate name or email..."
              aria-label="Search users by name or email"
            />

            <button type="submit">Search</button>

            {search && (
              <button
                type="button"
                className="admin-clear-button"
                onClick={clearSearch}
              >
                Clear
              </button>
            )}
          </form>

          {notice && (
            <div
              className="admin-alert admin-alert-success"
              role="status"
            >
              {notice}
            </div>
          )}

          {usersError && (
            <div
              className="admin-alert admin-alert-error"
              role="alert"
            >
              {usersError}
              <button
                type="button"
                onClick={() => loadUsers(pagination.page, search)}
              >
                Retry
              </button>
            </div>
          )}

          <div className="admin-table-wrap">
            <table className="admin-users-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Location</th>
                  <th>Joined</th>
                  <th>Account Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {loadingUsers ? (
                  <tr>
                    <td colSpan="6" className="admin-table-message">
                      Loading user accounts…
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="admin-table-message">
                      No matching user accounts found.
                    </td>
                  </tr>
                ) : (
                  users.map((user) => (
                    <tr key={user._id}>
                      <td>
                        <div className="admin-user-cell">
                          <span className="admin-user-avatar">
                            {(user.name || "U")
                              .charAt(0)
                              .toUpperCase()}
                          </span>

                          <span>
                            <strong>
                              {user.name || "Unnamed user"}
                            </strong>
                            <small>{user.email}</small>
                          </span>
                        </div>
                      </td>

                      <td>
                        <span
                          className={`admin-role-badge ${
                            user.role === "ADMIN"
                              ? "admin-role-admin"
                              : "admin-role-candidate"
                          }`}
                        >
                          {user.role || "USER"}
                        </span>
                      </td>

                      <td>{user.profile?.location || "—"}</td>

                      <td>{formatDate(user.createdAt)}</td>

                      <td>
                        <span
                          className={`admin-status ${
                            user.isActive
                              ? "is-active"
                              : "is-inactive"
                          }`}
                        >
                          {user.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td>
                        {user.role === "ADMIN" ? (
                          <span className="admin-protected-label">
                            Protected
                          </span>
                        ) : (
                          <button
                            type="button"
                            className={`admin-status-button ${
                              user.isActive
                                ? "deactivate"
                                : "activate"
                            }`}
                            disabled={
                              updatingUserId === user._id
                            }
                            onClick={() => toggleUserStatus(user)}
                          >
                            {updatingUserId === user._id
                              ? "Updating…"
                              : user.isActive
                                ? "Deactivate"
                                : "Activate"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="admin-pagination">
            <span>
              Page {pagination.page} of{" "}
              {Math.max(1, pagination.totalPages)}
            </span>

            <div>
              <button
                type="button"
                onClick={() => changePage(pagination.page - 1)}
                disabled={
                  loadingUsers || pagination.page <= 1
                }
              >
                Previous
              </button>

              <button
                type="button"
                onClick={() => changePage(pagination.page + 1)}
                disabled={
                  loadingUsers ||
                  pagination.page >= pagination.totalPages
                }
              >
                Next
              </button>
            </div>
          </div>
        </section>

        {/* JOB MANAGEMENT */}
        <section className="admin-panel admin-job-management" id="jobs">
          <div className="admin-panel-heading">
            <div>
              <h2>Job Management</h2>
              <p>
                View, search, filter, and control jobs collected from configured sources.
              </p>
            </div>

            <button
              type="button"
              className="admin-refresh-button"
              onClick={() => {
                loadJobs();
                loadJobSources();
              }}
              disabled={loadingJobs || loadingSources}
            >
              {loadingJobs || loadingSources ? "Refreshing…" : "Refresh Jobs"}
            </button>
          </div>

          <div className="admin-job-stats">
            <article className="admin-job-stat">
              <span>Total Jobs</span>
              <strong>{loadingJobs ? "…" : jobs.length}</strong>
            </article>

            <article className="admin-job-stat">
              <span>Enabled Jobs</span>
              <strong>{loadingJobs ? "…" : totalEnabledJobs}</strong>
            </article>

            <article className="admin-job-stat">
              <span>Disabled Jobs</span>
              <strong>{loadingJobs ? "…" : totalDisabledJobs}</strong>
            </article>

            <article className="admin-job-stat">
              <span>Active Sources</span>
              <strong>
                {loadingSources ? "…" : `${totalEnabledSources}/${jobSources.length}`}
              </strong>
            </article>
          </div>

          {jobNotice && (
            <div className="admin-alert admin-alert-success" role="status">
              {jobNotice}
            </div>
          )}

          {jobsError && (
            <div className="admin-alert admin-alert-error" role="alert">
              {jobsError}
              <button type="button" onClick={loadJobs}>
                Retry
              </button>
            </div>
          )}

          <div className="admin-job-sources">
            <div className="admin-job-section-heading">
              <div>
                <h3>Configured Job Sources</h3>
                <p>
                  Control which external job boards are included in CareerAI.
                </p>
              </div>
            </div>

            {sourcesError && (
              <div className="admin-alert admin-alert-error" role="alert">
                {sourcesError}
                <button type="button" onClick={loadJobSources}>
                  Retry
                </button>
              </div>
            )}

            {loadingSources ? (
              <p className="admin-muted">Loading configured sources…</p>
            ) : jobSources.length === 0 ? (
              <p className="admin-muted">No configured job sources found.</p>
            ) : (
              <div className="admin-source-list">
                {jobSources.map((source) => (
                  <div className="admin-source-card" key={source.key}>
                    <div className="admin-source-info">
                      <strong>{source.company}</strong>
                      <span>{source.platform}</span>
                      <span
                        className={`admin-status ${
                          source.enabled !== false ? "is-active" : "is-inactive"
                        }`}
                      >
                        {source.enabled !== false ? "Enabled" : "Disabled"}
                      </span>
                    </div>

                    <button
                      type="button"
                      className={`admin-status-button ${
                        source.enabled !== false ? "deactivate" : "activate"
                      }`}
                      disabled={updatingSourceKey === source.key}
                      onClick={() => toggleSourceStatus(source)}
                    >
                      {updatingSourceKey === source.key
                        ? "Updating…"
                        : source.enabled !== false
                          ? "Disable Source"
                          : "Enable Source"}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="admin-job-list-section">
            <div className="admin-job-section-heading">
              <div>
                <h3>Available Jobs</h3>
                <p>
                  {filteredJobs.length} matching job
                  {filteredJobs.length === 1 ? "" : "s"} found.
                </p>
              </div>
            </div>

            <div className="admin-job-filters">
              <input
                type="search"
                value={jobSearchInput}
                onChange={(event) => setJobSearchInput(event.target.value)}
                placeholder="Search title, company, location..."
                aria-label="Search jobs"
              />

              <select
                value={jobSourceFilter}
                onChange={(event) => setJobSourceFilter(event.target.value)}
                aria-label="Filter jobs by source"
              >
                <option value="ALL">All Sources</option>
                {sourceOptions.map((source) => (
                  <option value={source} key={source}>
                    {source}
                  </option>
                ))}
              </select>

              <select
                value={jobStatusFilter}
                onChange={(event) => setJobStatusFilter(event.target.value)}
                aria-label="Filter jobs by status"
              >
                <option value="ALL">All Statuses</option>
                <option value="ENABLED">Enabled</option>
                <option value="DISABLED">Disabled</option>
              </select>
            </div>

            <div className="admin-table-wrap">
              <table className="admin-users-table admin-jobs-table">
                <thead>
                  <tr>
                    <th>Job</th>
                    <th>Company</th>
                    <th>Location</th>
                    <th>Source</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {loadingJobs ? (
                    <tr>
                      <td colSpan="6" className="admin-table-message">
                        Loading jobs from configured sources…
                      </td>
                    </tr>
                  ) : currentJobs.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="admin-table-message">
                        No jobs match your search or filters.
                      </td>
                    </tr>
                  ) : (
                    currentJobs.map((job) => (
                      <tr key={job.id}>
                        <td>
                          <div className="admin-job-title-cell">
                            <strong>{job.title || "Untitled job"}</strong>
                            {job.jobUrl && (
                              <a
                                href={job.jobUrl}
                                target="_blank"
                                rel="noreferrer"
                              >
                                View listing
                              </a>
                            )}
                          </div>
                        </td>

                        <td>{job.company || "—"}</td>
                        <td>{job.location || "Not specified"}</td>
                        <td>
                          <span className="admin-role-badge admin-role-candidate">
                            {job.source || "Other"}
                          </span>
                        </td>

                        <td>
                          <span
                            className={`admin-status ${
                              job.isEnabled !== false
                                ? "is-active"
                                : "is-inactive"
                            }`}
                          >
                            {job.isEnabled !== false ? "Enabled" : "Disabled"}
                          </span>
                        </td>

                        <td>
                          <button
                            type="button"
                            className={`admin-status-button ${
                              job.isEnabled !== false
                                ? "deactivate"
                                : "activate"
                            }`}
                            disabled={updatingJobId === job.id}
                            onClick={() => toggleJobStatus(job)}
                          >
                            {updatingJobId === job.id
                              ? "Updating…"
                              : job.isEnabled !== false
                                ? "Disable"
                                : "Enable"}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="admin-pagination">
              <span>
                Page {jobPage} of {totalJobPages}
              </span>

              <div>
                <button
                  type="button"
                  onClick={() => setJobPage((page) => Math.max(1, page - 1))}
                  disabled={loadingJobs || jobPage <= 1}
                >
                  Previous
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setJobPage((page) => Math.min(totalJobPages, page + 1))
                  }
                  disabled={loadingJobs || jobPage >= totalJobPages}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="admin-content-grid">
          <article className="admin-panel" id="analytics">
            <h2>Application Analytics</h2>

            <p className="admin-panel-description">
              Application status totals from candidate tracking records.
            </p>

            {loadingDashboard ? (
              <p className="admin-muted">Loading analytics…</p>
            ) : statusEntries.length === 0 ? (
              <p className="admin-muted">
                No application records yet.
              </p>
            ) : (
              <div className="admin-status-list">
                {statusEntries.map(([status, count]) => (
                  <div className="admin-status-row" key={status}>
                    <span>{status}</span>
                    <strong>{count}</strong>
                  </div>
                ))}
              </div>
            )}
          </article>
        </section>

        <section
          className="admin-panel admin-recent-panel"
          id="activity"
        >
          <div className="admin-panel-heading">
            <div>
              <h2>Recent Registrations</h2>
              <p>The five most recently created accounts.</p>
            </div>
          </div>

          {loadingDashboard ? (
            <p className="admin-muted">
              Loading recent registrations…
            </p>
          ) : dashboard?.recentUsers?.length ? (
            <div className="admin-recent-list">
              {dashboard.recentUsers.map((user) => (
                <div className="admin-recent-user" key={user._id}>
                  <span className="admin-user-avatar">
                    {(user.name || "U")
                      .charAt(0)
                      .toUpperCase()}
                  </span>

                  <span className="admin-recent-user-details">
                    <strong>{user.name}</strong>
                    <small>{user.email}</small>
                  </span>

                  <span className="admin-recent-role">
                    {user.role}
                  </span>

                  <span className="admin-recent-date">
                    {formatDate(user.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="admin-muted">
              No registrations found.
            </p>
          )}
        </section>

        <footer className="admin-footer">
          CareerAI Admin Panel · 2026
        </footer>
      </main>
    </div>
  );
}

export default AdminDashboard;
