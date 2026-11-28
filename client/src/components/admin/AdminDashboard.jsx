
import { useNavigate } from "react-router-dom";
import "./AdminDashboard.css";

function AdminDashboard() {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("careerai_token");
    localStorage.removeItem("careerai_user");

    sessionStorage.removeItem("careerai_token");
    sessionStorage.removeItem("careerai_user");

    navigate("/login", { replace: true });
  };

  return (
    <div className="admin-dashboard">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          Career<span>AI</span>
          <small>ADMIN PANEL</small>
        </div>

        <nav className="admin-navigation">
          <a className="active" href="#overview">Overview</a>
          <a href="#candidates">Candidates</a>
          <a href="#jobs">Job Management</a>
          <a href="#analytics">Analytics</a>
          <a href="#activity">Activity Logs</a>
        </nav>

        <div className="admin-sidebar-bottom">
          <p>CareerAI Administration</p>
          <button type="button" onClick={handleLogout}>Logout</button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <div>
            <h1>Admin Dashboard</h1>
            <p>Monitor and manage your CareerAI platform.</p>
          </div>

          <div className="admin-profile">
            <div className="admin-avatar">A</div>
            <div>
              <strong>Administrator</strong>
              <small>Admin Account</small>
            </div>
          </div>
        </header>

        <section className="admin-welcome" id="overview">
          <div>
            <p>CAREERAI CONTROL CENTER</p>
            <h2>Welcome to your dashboard</h2>
            <span>Manage candidates, job listings and platform activity.</span>
          </div>
        </section>

        <section className="admin-stats">
          <article className="admin-stat-card">
            <span>Total Candidates</span>
            <h2>--</h2>
            <small>Awaiting database connection</small>
          </article>

          <article className="admin-stat-card">
            <span>Active Job Listings</span>
            <h2>--</h2>
            <small>Awaiting database connection</small>
          </article>

          <article className="admin-stat-card">
            <span>Applications</span>
            <h2>--</h2>
            <small>Awaiting database connection</small>
          </article>

          <article className="admin-stat-card">
            <span>Platform Activity</span>
            <h2>--</h2>
            <small>Awaiting database connection</small>
          </article>
        </section>

        <section className="admin-content-grid">
          <article className="admin-panel" id="candidates">
            <div className="admin-panel-heading">
              <div>
                <h3>Candidate Management</h3>
                <p>Manage registered candidate accounts.</p>
              </div>
              <span>Coming next</span>
            </div>

            <div className="admin-empty-state">
              <h4>Candidate records will appear here</h4>
              <p>
                You will be able to view accounts, manage account status
                and monitor registrations.
              </p>
            </div>
          </article>

          <article className="admin-panel" id="jobs">
            <div className="admin-panel-heading">
              <div>
                <h3>Job Management</h3>
                <p>Manage job sources and listings.</p>
              </div>
              <span>Coming next</span>
            </div>

            <div className="admin-empty-state">
              <h4>Job management tools</h4>
              <p>
                You will be able to synchronize job sources, review
                errors and manage expired or duplicate listings.
              </p>
            </div>
          </article>
        </section>

        <section className="admin-panel admin-bottom-panel" id="analytics">
          <h3>Platform Analytics</h3>
          <p>
            Candidate registrations, job activity and platform statistics
            will be displayed here after backend integration.
          </p>
        </section>

        <section className="admin-panel admin-bottom-panel" id="activity">
          <h3>Recent Admin Activity</h3>
          <p>
            Administrative actions and activity history will appear here
            after audit logging is implemented.
          </p>
        </section>

        <footer className="admin-footer">
          CareerAI Admin Panel | 2026
        </footer>
      </main>
    </div>
  );
}

export default AdminDashboard;
