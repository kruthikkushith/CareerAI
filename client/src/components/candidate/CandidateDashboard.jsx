
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./CandidateDashboard.css";

const API_URL = "http://localhost:5000/api";

function CandidateDashboard() {
  const navigate = useNavigate();

  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phone: "",
    location: "",
    skills: "",
    education: "",
    experience: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  // Resume upload states
const [selectedResume, setSelectedResume] = useState(null);
const [uploadingResume, setUploadingResume] = useState(false);
const [resumeError, setResumeError] = useState("");
const [resumeMessage, setResumeMessage] = useState("");
const [extractedResumeText, setExtractedResumeText] = useState("");
const [detectedSkills, setDetectedSkills] = useState([]);
const [skillAnalysis, setSkillAnalysis] = useState(null);
  const handleLogout = () => {
    localStorage.removeItem("careerai_token");
    localStorage.removeItem("careerai_user");
    sessionStorage.removeItem("careerai_token");
    sessionStorage.removeItem("careerai_user");

    navigate("/login", { replace: true });
  };

  // Fetch candidate profile from backend
  useEffect(() => {
    const fetchProfile = async () => {
      const token =
        localStorage.getItem("careerai_token") ||
        sessionStorage.getItem("careerai_token");

      if (!token) {
        navigate("/login", { replace: true });
        return;
      }

      try {
        const response = await fetch(`${API_URL}/profile`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (response.status === 401) {
          handleLogout();
          return;
        }

        if (!response.ok) {
          throw new Error(data.message || "Unable to load profile.");
        }

        const user = data.user;

        setProfile({
          name: user.name || "",
          email: user.email || "",
          phone: user.profile?.phone || "",
          location: user.profile?.location || "",
          skills: user.profile?.skills?.join(", ") || "",
          education: user.profile?.education || "",
          experience: user.profile?.experience || "",
        });
      } catch (err) {
        setError(err.message || "Unable to connect to the server.");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [navigate]);

  // Handle profile input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setProfile((previousProfile) => ({
      ...previousProfile,
      [name]: value,
    }));
  };

  // Save candidate profile to MongoDB
  const handleSaveProfile = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");
    setSaving(true);

    const token =
      localStorage.getItem("careerai_token") ||
      sessionStorage.getItem("careerai_token");

    if (!token) {
      handleLogout();
      return;
    }

    try {
      const response = await fetch(`${API_URL}/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: profile.name,
          phone: profile.phone,
          location: profile.location,
          skills: profile.skills
            .split(",")
            .map((skill) => skill.trim())
            .filter(Boolean),
          education: profile.education,
          experience: profile.experience,
        }),
      });

      const data = await response.json();

      if (response.status === 401) {
        handleLogout();
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to save profile.");
      }

      const updatedUser = data.user;

      setProfile((previousProfile) => ({
        ...previousProfile,
        name: updatedUser.name,
        email: updatedUser.email,
      }));

      const storage = localStorage.getItem("careerai_token")
        ? localStorage
        : sessionStorage;

      storage.setItem("careerai_user", JSON.stringify({
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
      }));

      setMessage("Your profile has been saved successfully!");
    } catch (err) {
      setError(err.message || "Unable to save profile.");
    } finally {
      setSaving(false);
    }
  };

  // Upload resume to backend and extract text
  const handleUploadResume = async () => {
    setResumeError("");
    setResumeMessage("");
    setExtractedResumeText("");

    if (!selectedResume) {
      setResumeError("Please select a PDF resume first.");
      return;
    }

    if (selectedResume.type !== "application/pdf") {
      setResumeError("Only PDF files are allowed.");
      return;
    }

    if (selectedResume.size > 5 * 1024 * 1024) {
      setResumeError("Resume file must be smaller than 5 MB.");
      return;
    }

    const token =
      localStorage.getItem("careerai_token") ||
      sessionStorage.getItem("careerai_token");

    if (!token) {
      handleLogout();
      return;
    }

    setUploadingResume(true);

    try {
      const formData = new FormData();
      formData.append("resume", selectedResume);

      const response = await fetch(`${API_URL}/resume/upload`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (response.status === 401) {
        handleLogout();
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Resume upload failed.");
      }

      setResumeMessage(data.message);
      setExtractedResumeText(data.resume.extractedText);
      setDetectedSkills(data.resume.detectedSkills || []);
      setSkillAnalysis(data.resume.skillAnalysis || null);
    } catch (err) {
      setResumeError(err.message || "Unable to upload resume.");
    } finally {
      setUploadingResume(false);
    }
  };


  return (
    <div className="candidate-dashboard">
      <aside className="candidate-sidebar">
        <div className="candidate-brand">
          Career<span>AI</span>
          <small>CANDIDATE PORTAL</small>
        </div>

        <nav className="candidate-navigation">
          <a className="active" href="#dashboard">Dashboard</a>
          <a href="#profile">My Profile</a>
          <a href="#resume">Resume Analysis</a>
          <a href="#recommendations">Recommended Jobs</a>
          <a href="#saved-jobs">Saved Jobs</a>
          <a href="#applications">My Applications</a>
          <a href="#notifications">Notifications</a>
        </nav>

        <div className="candidate-sidebar-bottom">
          <p>Your career journey starts here.</p>
          <button type="button" onClick={handleLogout}>Logout</button>
        </div>
      </aside>

      <main className="candidate-main">
        <header className="candidate-header">
          <div>
            <h1>Candidate Dashboard</h1>
            <p>Discover opportunities and move forward in your career.</p>
          </div>

          <div className="candidate-user">
            <div className="candidate-avatar">
              {profile.name ? profile.name.charAt(0).toUpperCase() : "C"}
            </div>
            <div>
              <strong>{profile.name || "Candidate"}</strong>
              <small>{profile.email || "Candidate Account"}</small>
            </div>
          </div>
        </header>

        <section className="candidate-welcome" id="dashboard">
          <div>
            <p>YOUR CAREER JOURNEY</p>
            <h2>Welcome to CareerAI, {profile.name || "Candidate"}!</h2>
            <span>
              Find opportunities that match your skills, experience and goals.
            </span>
          </div>
        </section>

        <section className="candidate-stats">
          <article className="candidate-stat-card">
            <span>Recommended Jobs</span>
            <h2>--</h2>
            <small>Based on your profile</small>
          </article>

          <article className="candidate-stat-card">
            <span>Saved Jobs</span>
            <h2>--</h2>
            <small>Your bookmarked opportunities</small>
          </article>

          <article className="candidate-stat-card">
            <span>Applications</span>
            <h2>--</h2>
            <small>Your application activity</small>
          </article>

          <article className="candidate-stat-card">
            <span>Profile Completion</span>
            <h2>--</h2>
            <small>Complete your profile to improve matching</small>
          </article>
        </section>

        <section className="candidate-content-grid">
          <article className="candidate-panel" id="profile">
            <div className="candidate-panel-heading">
              <div>
                <h3>My Profile</h3>
                <p>Manage your professional information.</p>
              </div>
              <span>Edit Profile</span>
            </div>

            {loading ? (
              <div className="candidate-empty-state">
                <p>Loading your profile...</p>
              </div>
            ) : (
              <form onSubmit={handleSaveProfile}>
                <div className="candidate-empty-state">
                  {error && (
                    <p role="alert" style={{ color: "red" }}>{error}</p>
                  )}

                  {message && (
                    <p role="status" style={{ color: "green" }}>{message}</p>
                  )}

                  <div className="profile-form-grid">
                    <label>
                      Full Name
                      <input
                        type="text"
                        name="name"
                        value={profile.name}
                        onChange={handleChange}
                        minLength={2}
                        maxLength={60}
                        required
                      />
                    </label>

                    <label>
                      Email Address
                      <input
                        type="email"
                        value={profile.email}
                        readOnly
                      />
                    </label>

                    <label>
                      Phone Number
                      <input
                        type="tel"
                        name="phone"
                        value={profile.phone}
                        onChange={handleChange}
                        placeholder="Enter phone number"
                      />
                    </label>

                    <label>
                      Location
                      <input
                        type="text"
                        name="location"
                        value={profile.location}
                        onChange={handleChange}
                        placeholder="Enter your location"
                      />
                    </label>

                    <label className="profile-full-width">
                      Technical Skills
                      <textarea
                        name="skills"
                        value={profile.skills}
                        onChange={handleChange}
                        placeholder="Example: JavaScript, React, Node.js, MongoDB"
                        rows="3"
                      />
                      <small>Separate each skill with a comma.</small>
                    </label>

                    <label className="profile-full-width">
                      Education
                      <textarea
                        name="education"
                        value={profile.education}
                        onChange={handleChange}
                        placeholder="Enter your educational qualifications"
                        rows="3"
                      />
                    </label>

                    <label className="profile-full-width">
                      Work Experience
                      <textarea
                        name="experience"
                        value={profile.experience}
                        onChange={handleChange}
                        placeholder="Describe your work experience or projects"
                        rows="3"
                      />
                    </label>
                  </div>

                  <button type="submit" disabled={saving}>
                    {saving ? "Saving..." : "Save Profile"}
                  </button>
                </div>
              </form>
            )}
          </article>

          
<article className="candidate-panel" id="resume">
  <div className="candidate-panel-heading">
    <div>
      <h3>Resume Upload & Analysis</h3>
      <p>Upload your resume to extract its text.</p>
    </div>
    <span>PDF Supported</span>
  </div>

  <div className="resume-upload-area">
    <label htmlFor="resume-file">
      Select your resume (PDF only)
    </label>

    <input
      id="resume-file"
      type="file"
      accept="application/pdf,.pdf"
      onChange={(e) => {
        setSelectedResume(e.target.files?.[0] || null);
        setResumeError("");
        setResumeMessage("");
        setExtractedResumeText("");
      }}
    />

    {selectedResume && (
      <p className="resume-file-name">
        Selected file: {selectedResume.name}
      </p>
    )}

    <button
      type="button"
      onClick={handleUploadResume}
      disabled={uploadingResume}
      className="resume-upload-btn"
    >
      {uploadingResume ? "Uploading..." : "Upload Resume"}
    </button>

    {resumeError && (
      <p className="resume-error" role="alert">
        {resumeError}
      </p>
    )}

    {resumeMessage && (
      <p className="resume-success" role="status">
        {resumeMessage}
      </p>
    )}
  </div>

  
{detectedSkills.length > 0 && (
  <div className="resume-detected-skills">
    <h4>Skills Detected in Your Resume</h4>
    <p>CareerAI identified these skills from your resume:</p>

    <div className="resume-skills-list">
      {detectedSkills.map((skill, index) => (
        <span className="resume-skill-tag" key={index}>
          {skill}
        </span>
      ))}
    </div>
  </div>
)}
{skillAnalysis && (
  <div className="skill-analysis-section">
    <h4>Resume vs Profile Skill Analysis</h4>

    <p>
      Skills matched between your resume and profile:
      <strong> {skillAnalysis.matchCount}</strong>
    </p>

    <div className="skill-analysis-group">
      <h5>In Your Resume but Not in Your Profile</h5>

      {skillAnalysis.missingFromProfile.length > 0 ? (
        <div className="resume-skills-list">
          {skillAnalysis.missingFromProfile.map((skill, index) => (
            <span className="resume-skill-tag" key={index}>
              {skill}
            </span>
          ))}
        </div>
      ) : (
        <p>All detected resume skills are already in your profile.</p>
      )}
    </div>

    <div className="skill-analysis-group">
      <h5>In Your Profile but Not Detected in Your Resume</h5>

      {skillAnalysis.missingFromResume.length > 0 ? (
        <div className="resume-skills-list">
          {skillAnalysis.missingFromResume.map((skill, index) => (
            <span className="resume-skill-tag" key={index}>
              {skill}
            </span>
          ))}
        </div>
      ) : (
        <p>All your profile skills were detected in your resume.</p>
      )}
    </div>

    <p className="skill-analysis-note">
      Note: A skill not detected in your resume may simply be missing from
      the document or not recognized by CareerAI. It does not mean you
      lack that skill.
    </p>
  </div>
)}

{extractedResumeText && (
  <details className="resume-extracted-result">
    <summary>View Extracted Resume Text</summary>
    <pre>{extractedResumeText}</pre>
  </details>
)}

</article>

        </section>

        <section className="candidate-panel candidate-section" id="recommendations">
          <div className="candidate-panel-heading">
            <div>
              <h3>Recommended Jobs</h3>
              <p>Explore opportunities that match your profile.</p>
            </div>
            <span>Coming next</span>
          </div>

          <div className="candidate-empty-state">
            <h4>Your personalized job recommendations will appear here</h4>
            <p>
              Recommendations will use your skills, education,
              experience and preferences.
            </p>
          </div>
        </section>

        <section className="candidate-content-grid candidate-section">
          <article className="candidate-panel" id="saved-jobs">
            <h3>Saved Jobs</h3>
            <p className="candidate-description">
              Keep track of opportunities you want to apply for.
            </p>
            <div className="candidate-empty-state">
              <h4>No saved jobs yet</h4>
              <p>Your saved opportunities will appear here.</p>
            </div>
          </article>

          <article className="candidate-panel" id="applications">
            <h3>My Applications</h3>
            <p className="candidate-description">
              Monitor the progress of your job applications.
            </p>
            <div className="candidate-empty-state">
              <h4>Application tracking</h4>
              <p>
                Track applications and their statuses in one place.
              </p>
            </div>
          </article>
        </section>

        <section className="candidate-panel candidate-section" id="notifications">
          <h3>Notifications</h3>
          <p className="candidate-description">
            Stay updated about job matches and application activity.
          </p>
          <div className="candidate-empty-state">
            <h4>You're all caught up</h4>
            <p>New notifications will appear here when available.</p>
          </div>
        </section>

        <footer className="candidate-footer">
          CareerAI Candidate Portal | 2026
        </footer>
      </main>
    </div>
  );
}

export default CandidateDashboard;
