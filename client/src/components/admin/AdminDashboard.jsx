
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminDashboard.css";

const API_URL = "http://localhost:5000/api";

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

  useEffect(() => {
    loadDashboard();
    loadUsers(1, "");
  }, [loadDashboard, loadUsers]);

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

        <section className="admin-content-grid">
          <article className="admin-panel" id="jobs">
            <h2>Job Management</h2>

            <p className="admin-panel-description">
              Job-source and listing management is not exposed by
              the current admin API. This section will be connected
              when admin job-management endpoints are added.
            </p>

            <span className="admin-feature-label">
              Backend endpoint not available yet
            </span>
          </article>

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
