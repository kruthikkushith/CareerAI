
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./CandidateDashboard.css";

import { API_URL } from "../../config/api.js";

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
    careerInterests: [],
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

  // Job recommendation states
  const [recommendations, setRecommendations] = useState([]);
  const [recommendationsLoading, setRecommendationsLoading] = useState(true);
  const [recommendationsError, setRecommendationsError] = useState("");
  const [recommendationRefresh, setRecommendationRefresh] = useState(0);

  // Saved jobs states
  const [savedJobs, setSavedJobs] = useState([]);
  const [savedJobsLoading, setSavedJobsLoading] = useState(true);
  const [savedJobsError, setSavedJobsError] = useState("");
  const [savingJobId, setSavingJobId] = useState("");
  const [removingJobId, setRemovingJobId] = useState("");
  const [savedJobsMessage, setSavedJobsMessage] = useState("");

  // Application tracking states
  const [applications, setApplications] = useState([]);
  const [applicationsLoading, setApplicationsLoading] = useState(true);
  const [applicationsError, setApplicationsError] = useState("");
  const [applicationsMessage, setApplicationsMessage] = useState("");
  const [trackingJobId, setTrackingJobId] = useState("");
  const [updatingApplicationId, setUpdatingApplicationId] = useState("");
  const [deletingApplicationId, setDeletingApplicationId] = useState("");

  const handleLogout = () => {
    localStorage.removeItem("careerai_token");
    localStorage.removeItem("careerai_user");
    sessionStorage.removeItem("careerai_token");
    sessionStorage.removeItem("careerai_user");

    navigate("/login", { replace: true });
  };

  // Fetch candidate profile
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
const savedResumeSkills = user.profile?.resumeSkills || [];
const savedProfileSkills = user.profile?.skills || [];

setProfile({
  name: user.name || "",
  email: user.email || "",
  phone: user.profile?.phone || "",
  location: user.profile?.location || "",
  skills: savedProfileSkills.join(", "),
  education: user.profile?.education || "",
  experience: user.profile?.experience || "",
  careerInterests: user.profile?.careerInterests || [],
});

// Restore detected resume skills after refresh or login.
setDetectedSkills(savedResumeSkills);

// Recalculate resume vs profile skill analysis.
setSkillAnalysis(user.skillAnalysis || null);
      } catch (err) {
        setError(err.message || "Unable to connect to the server.");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [navigate]);

  // Fetch personalized job recommendations
  useEffect(() => {
    const fetchRecommendations = async () => {
      const token =
        localStorage.getItem("careerai_token") ||
        sessionStorage.getItem("careerai_token");

      if (!token) {
        navigate("/login", { replace: true });
        return;
      }

      setRecommendationsLoading(true);
      setRecommendationsError("");

      try {
        const response = await fetch(`${API_URL}/jobs/recommended`, {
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
          throw new Error(
            data.message || "Unable to load job recommendations."
          );
        }

        setRecommendations(data.recommendations || []);
      } catch (err) {
        setRecommendationsError(
          err.message || "Unable to load job recommendations."
        );
      } finally {
        setRecommendationsLoading(false);
      }
    };

    fetchRecommendations();
  }, [navigate, recommendationRefresh]);

  // Fetch saved jobs
  useEffect(() => {
    const fetchSavedJobs = async () => {
      const token =
        localStorage.getItem("careerai_token") ||
        sessionStorage.getItem("careerai_token");

      if (!token) {
        navigate("/login", { replace: true });
        return;
      }

      setSavedJobsLoading(true);
      setSavedJobsError("");

      try {
        const response = await fetch(`${API_URL}/saved-jobs`, {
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
          throw new Error(data.message || "Unable to load saved jobs.");
        }

        setSavedJobs(data.savedJobs || []);
      } catch (err) {
        setSavedJobsError(
          err.message || "Unable to load saved jobs."
        );
      } finally {
        setSavedJobsLoading(false);
      }
    };

    fetchSavedJobs();
  }, [navigate]);

  // Fetch tracked applications
  useEffect(() => {
    const fetchApplications = async () => {
      const token =
        localStorage.getItem("careerai_token") ||
        sessionStorage.getItem("careerai_token");

      if (!token) {
        navigate("/login", { replace: true });
        return;
      }

      setApplicationsLoading(true);
      setApplicationsError("");

      try {
        const response = await fetch(`${API_URL}/applications`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await response.json();

        if (response.status === 401) {
          handleLogout();
          return;
        }

        if (!response.ok) {
          throw new Error(data.message || "Unable to load applications.");
        }

        setApplications(data.applications || []);
      } catch (err) {
        setApplicationsError(err.message || "Unable to load applications.");
      } finally {
        setApplicationsLoading(false);
      }
    };

    fetchApplications();
  }, [navigate]);

  // Check whether a job is already saved
  const savedJobIds = new Set(
    savedJobs.map((savedJob) => String(savedJob.jobId))
  );

  // Save a recommended job
  const handleSaveJob = async (job) => {
    const jobId = job.id || job.jobId;

    if (!jobId) {
      setSavedJobsError("Unable to save this job because its ID is missing.");
      return;
    }

    const jobIdString = String(jobId);

    if (savedJobIds.has(jobIdString)) {
      setSavedJobsMessage("This job is already saved.");
      return;
    }

    const token =
      localStorage.getItem("careerai_token") ||
      sessionStorage.getItem("careerai_token");

    if (!token) {
      handleLogout();
      return;
    }

    setSavingJobId(jobIdString);
    setSavedJobsError("");
    setSavedJobsMessage("");

    try {
      const response = await fetch(`${API_URL}/saved-jobs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          jobId: jobIdString,
          company: job.company || "Company not specified",
          title: job.title || "Untitled Job",
          location: job.location || "",
          jobUrl:
            job.jobUrl ||
            job.url ||
            job.absolute_url ||
            "",
          applicationUrl:
            job.applicationUrl ||
            job.jobUrl ||
            job.url ||
            job.absolute_url ||
            "",
        }),
      });

      const data = await response.json();

      if (response.status === 401) {
        handleLogout();
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to save this job.");
      }

      setSavedJobs((previousJobs) => [
        data.savedJob,
        ...previousJobs.filter(
          (item) => String(item.jobId) !== jobIdString
        ),
      ]);

      setSavedJobsMessage("Job saved successfully!");
    } catch (err) {
      setSavedJobsError(err.message || "Unable to save this job.");
    } finally {
      setSavingJobId("");
    }
  };

  // Remove a saved job
  const handleRemoveSavedJob = async (jobId) => {
    const token =
      localStorage.getItem("careerai_token") ||
      sessionStorage.getItem("careerai_token");

    if (!token) {
      handleLogout();
      return;
    }

    const jobIdString = String(jobId);

    setRemovingJobId(jobIdString);
    setSavedJobsError("");
    setSavedJobsMessage("");

    try {
      const response = await fetch(
        `${API_URL}/saved-jobs/${encodeURIComponent(jobIdString)}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (response.status === 401) {
        handleLogout();
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to remove saved job.");
      }

      setSavedJobs((previousJobs) =>
        previousJobs.filter(
          (item) => String(item.jobId) !== jobIdString
        )
      );

      setSavedJobsMessage("Job removed from your saved jobs.");
    } catch (err) {
      setSavedJobsError(
        err.message || "Unable to remove this saved job."
      );
    } finally {
      setRemovingJobId("");
    }
  };

  // IDs of jobs already being tracked
  const trackedJobIds = new Set(
    applications.map((application) => String(application.jobId))
  );

  // Add a job to application tracking
  const handleTrackApplication = async (job) => {
    const jobId = job.id || job.jobId;
    if (!jobId) {
      setApplicationsError("Unable to track this job because its ID is missing.");
      return;
    }

    const jobIdString = String(jobId);
    if (trackedJobIds.has(jobIdString)) {
      setApplicationsMessage("This job is already in your applications.");
      return;
    }

    const token =
      localStorage.getItem("careerai_token") ||
      sessionStorage.getItem("careerai_token");

    if (!token) {
      handleLogout();
      return;
    }

    setTrackingJobId(jobIdString);
    setApplicationsError("");
    setApplicationsMessage("");

    try {
      const response = await fetch(`${API_URL}/applications`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          jobId: jobIdString,
          company: job.company || "Company not specified",
          title: job.title || "Untitled Job",
          location: job.location || "",
          jobUrl: job.jobUrl || job.url || job.absolute_url || "",
          applicationUrl:
            job.applicationUrl || job.jobUrl || job.url || job.absolute_url || "",
          status: "Applied",
          dateApplied: new Date().toISOString(),
        }),
      });

      const data = await response.json();

      if (response.status === 401) {
        handleLogout();
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to track this application.");
      }

      const newApplication = data.application;
      if (newApplication) {
        setApplications((previous) => [
          newApplication,
          ...previous.filter((item) => String(item.jobId) !== jobIdString),
        ]);
      } else {
        // Refresh the list if the API response does not include the created record.
        const refreshResponse = await fetch(`${API_URL}/applications`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const refreshData = await refreshResponse.json();
        if (refreshResponse.ok) setApplications(refreshData.applications || []);
      }

      setApplicationsMessage("Job added to My Applications.");
    } catch (err) {
      setApplicationsError(err.message || "Unable to track this application.");
    } finally {
      setTrackingJobId("");
    }
  };

  // Update an application's status or notes
  const handleUpdateApplication = async (applicationId, updates) => {
    const token =
      localStorage.getItem("careerai_token") ||
      sessionStorage.getItem("careerai_token");

    if (!token) {
      handleLogout();
      return;
    }

    setUpdatingApplicationId(applicationId);
    setApplicationsError("");
    setApplicationsMessage("");

    try {
      const response = await fetch(`${API_URL}/applications/${applicationId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updates),
      });
      const data = await response.json();

      if (response.status === 401) {
        handleLogout();
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to update application.");
      }

      setApplications((previous) =>
        previous.map((item) =>
          item._id === applicationId
            ? { ...item, ...(data.application || updates) }
            : item
        )
      );
      setApplicationsMessage("Application updated successfully.");
    } catch (err) {
      setApplicationsError(err.message || "Unable to update application.");
    } finally {
      setUpdatingApplicationId("");
    }
  };

  // Delete an application from the tracking list
  const handleDeleteApplication = async (applicationId) => {
    const token =
      localStorage.getItem("careerai_token") ||
      sessionStorage.getItem("careerai_token");

    if (!token) {
      handleLogout();
      return;
    }

    setDeletingApplicationId(applicationId);
    setApplicationsError("");
    setApplicationsMessage("");

    try {
      const response = await fetch(`${API_URL}/applications/${applicationId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();

      if (response.status === 401) {
        handleLogout();
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete application.");
      }

      setApplications((previous) =>
        previous.filter((item) => item._id !== applicationId)
      );
      setApplicationsMessage("Application removed successfully.");
    } catch (err) {
      setApplicationsError(err.message || "Unable to delete application.");
    } finally {
      setDeletingApplicationId("");
    }
  };

  // Handle profile input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setProfile((previousProfile) => ({
      ...previousProfile,
      [name]: value,
    }));
  };

  // Save candidate profile
  const handleSaveProfile = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");
    setSaving(true);

    const token =
      localStorage.getItem("careerai_token") ||
      sessionStorage.getItem("careerai_token");

    if (!token) {
      setSaving(false);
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
          careerInterests: profile.careerInterests,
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

      storage.setItem(
        "careerai_user",
        JSON.stringify({
          id: updatedUser.id,
          name: updatedUser.name,
          email: updatedUser.email,
          role: updatedUser.role,
        })
      );

      setMessage("Your profile has been saved successfully!");
      setRecommendationRefresh((current) => current + 1);
    } catch (err) {
      setError(err.message || "Unable to save profile.");
    } finally {
      setSaving(false);
    }
  };

  // Upload resume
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
      setRecommendationRefresh((current) => current + 1);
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
            <h2>{recommendations.length}</h2>
            <small>Based on your profile</small>
          </article>

          <article className="candidate-stat-card">
            <span>Saved Jobs</span>
            <h2>{savedJobs.length}</h2>
            <small>Your bookmarked opportunities</small>
          </article>

          <article className="candidate-stat-card">
            <span>Applications</span>
            <h2>{applications.length}</h2>
            <small>Your tracked applications</small>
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

                    <div className="profile-full-width career-interests-section">
                      <label>Career Interests</label>

                      <p>Select the job roles you are interested in:</p>

                      <div className="career-interests-grid">
                        {[
                          "Full Stack Developer",
                          "Frontend Developer",
                          "Backend Developer",
                          "Java Developer",
                          "Python Developer",
                          "Software Engineer",
                          "Data Analyst",
                          "Data Scientist",
                          "Machine Learning Engineer",
                          "AI Engineer",
                          "DevOps Engineer",
                          "Cloud Engineer",
                          "Cybersecurity Engineer",
                          "Mobile App Developer",
                          "UI/UX Designer",
                        ].map((interest) => (
                          <label className="career-interest-option" key={interest}>
                            <input
                              type="checkbox"
                              checked={profile.careerInterests.includes(interest)}
                              onChange={(e) => {
                                setProfile((previousProfile) => ({
                                  ...previousProfile,
                                  careerInterests: e.target.checked
                                    ? [...previousProfile.careerInterests, interest]
                                    : previousProfile.careerInterests.filter(
                                        (item) => item !== interest
                                      ),
                                }));
                              }}
                            />
                            <span>{interest}</span>
                          </label>
                        ))}
                      </div>

                      <small>You can select multiple career interests.</small>
                    </div>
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
                  Note: A skill not detected in your resume may simply be
                  missing from the document or not recognized by CareerAI.
                  It does not mean you lack that skill.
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

        {/* Recommended Jobs */}
        <section className="candidate-panel candidate-section" id="recommendations">
          <div className="candidate-panel-heading">
            <div>
              <h3>Recommended Jobs</h3>
              <p>
                Ranked using available skills, career interests and experience
                information.
              </p>
            </div>
            <span>{recommendations.length} Jobs Found</span>
          </div>

          {recommendationsLoading ? (
            <div className="candidate-empty-state">
              <h4>Loading your job recommendations...</h4>
              <p>Please wait while CareerAI analyses your skills.</p>
            </div>
          ) : recommendationsError ? (
            <div className="candidate-empty-state">
              <h4>Unable to load recommendations</h4>
              <p>{recommendationsError}</p>
              <button
                type="button"
                onClick={() =>
                  setRecommendationRefresh((current) => current + 1)
                }
              >
                Try Again
              </button>
            </div>
          ) : recommendations.length === 0 ? (
            <div className="candidate-empty-state">
              <h4>No recommendations available</h4>
              <p>
                Update your profile skills or upload your resume to get
                recommendations.
              </p>
            </div>
          ) : (
            <>
              <div className="recommendation-list">
                {recommendations.map((job, index) => {
                  const jobLink =
                    job.applicationUrl ||
                    job.jobUrl ||
                    job.url ||
                    job.absolute_url;

                  const jobId = job.id || job.jobId;
                  const jobIdString = jobId ? String(jobId) : "";
                  const isSaved = jobIdString
                    ? savedJobIds.has(jobIdString)
                    : false;
                  const isSaving = savingJobId === jobIdString;

                  return (
                    <article
                      className="recommendation-card"
                      key={
                        job.id ||
                        job.jobId ||
                        jobLink ||
                        `${job.title}-${index}`
                      }
                    >
                      <div className="recommendation-top">
                        <div>
                          <h4>{job.title || "Untitled Job"}</h4>
                          <p>{job.company || "Company not specified"}</p>
                          <p>{job.location || "Location not specified"}</p>
                        </div>

                        <span className="recommendation-match">
                          {job.matchPercentage === null ||
                          job.matchPercentage === undefined
                            ? "Overall match unavailable"
                            : `${job.matchPercentage}% Overall match`}
                        </span>
                      </div>

                      {job.matchFactors?.length > 0 && (
                        <div className="recommendation-factors">
                          <strong>Match breakdown:</strong>
                          <div>
                            {job.matchFactors.map((factor) => (
                              <span key={factor.name}>
                                {factor.name}: {factor.score}%
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="recommendation-skills">
                        <strong>Matched Skills:</strong>
                        <div>
                          {job.matchedSkills?.length > 0 ? (
                            job.matchedSkills.map((skill) => (
                              <span
                                className="recommendation-skill-tag"
                                key={skill}
                              >
                                {skill}
                              </span>
                            ))
                          ) : (
                            <span>No matching skills detected</span>
                          )}
                        </div>
                      </div>

                      {job.missingSkills?.length > 0 && (
                        <div className="recommendation-skills">
                          <strong>Skills to Improve:</strong>
                          <div>
                            {job.missingSkills.map((skill) => (
                              <span
                                className="recommendation-skill-tag missing"
                                key={skill}
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {job.matchMessage && (
                        <p className="recommendation-note">
                          {job.matchMessage}
                        </p>
                      )}

                      {job.matchPercentage === null &&
                        job.matchFactors?.some(
                          (factor) => factor.name === "Career interest"
                        ) && (
                          <p className="recommendation-note">
                            Career interest may match this job, but a reliable
                            overall technical skill match is unavailable.
                          </p>
                        )}

                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          alignItems: "center",
                          gap: "10px",
                          marginTop: "12px",
                        }}
                      >
                        {jobLink ? (
                          <a
                            className="recommendation-link"
                            href={jobLink}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            View Job & Apply
                          </a>
                        ) : (
                          <span>Application link unavailable</span>
                        )}

                        <button
                          type="button"
                          onClick={() => handleSaveJob(job)}
                          disabled={!jobId || isSaved || isSaving}
                          style={{
                            padding: "10px 16px",
                            border: "none",
                            borderRadius: "6px",
                            cursor:
                              !jobId || isSaved || isSaving
                                ? "not-allowed"
                                : "pointer",
                            background: isSaved ? "#e5e7eb" : "#5145cd",
                            color: isSaved ? "#374151" : "#ffffff",
                            opacity: isSaving ? 0.7 : 1,
                          }}
                        >
                          {isSaved
                            ? "Saved"
                            : isSaving
                              ? "Saving..."
                              : "Save Job"}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleTrackApplication(job)}
                          disabled={
                            !jobId ||
                            trackedJobIds.has(jobIdString) ||
                            trackingJobId === jobIdString
                          }
                          style={{
                            padding: "10px 16px",
                            border: "1px solid #0f766e",
                            borderRadius: "6px",
                            cursor:
                              !jobId ||
                              trackedJobIds.has(jobIdString) ||
                              trackingJobId === jobIdString
                                ? "not-allowed"
                                : "pointer",
                            background: trackedJobIds.has(jobIdString)
                              ? "#e5e7eb"
                              : "#0f766e",
                            color: trackedJobIds.has(jobIdString) ? "#374151" : "#ffffff",
                          }}
                        >
                          {trackedJobIds.has(jobIdString)
                            ? "Tracking"
                            : trackingJobId === jobIdString
                              ? "Adding..."
                              : "Track Application"}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              <p className="recommendation-note">
                Overall match is an estimate based on the available matching
                factors. It does not guarantee job suitability, eligibility
                or selection.
              </p>
            </>
          )}
        </section>

        <section className="candidate-content-grid candidate-section">
          <article className="candidate-panel" id="saved-jobs">
            <div className="candidate-panel-heading">
              <div>
                <h3>Saved Jobs</h3>
                <p>Keep track of opportunities you want to apply for.</p>
              </div>
              <span>{savedJobs.length} Saved</span>
            </div>

            {savedJobsMessage && (
              <p role="status" style={{ color: "green", marginBottom: "12px" }}>
                {savedJobsMessage}
              </p>
            )}

            {savedJobsError && (
              <p role="alert" style={{ color: "red", marginBottom: "12px" }}>
                {savedJobsError}
              </p>
            )}

            {savedJobsLoading ? (
              <div className="candidate-empty-state">
                <p>Loading your saved jobs...</p>
              </div>
            ) : savedJobs.length === 0 ? (
              <div className="candidate-empty-state">
                <h4>No saved jobs yet</h4>
                <p>
                  Use the Save Job button on a recommendation to bookmark
                  opportunities here.
                </p>
              </div>
            ) : (
              <div className="saved-job-list">
                {savedJobs.map((job) => {
                  const savedJobLink =
                    job.applicationUrl || job.jobUrl;

                  const isRemoving =
                    removingJobId === String(job.jobId);

                  return (
                    <article
                      className="saved-job-card"
                      key={job._id || job.jobId}
                      style={{
                        padding: "16px",
                        marginTop: "12px",
                        border: "1px solid #e2e8f0",
                        borderRadius: "8px",
                      }}
                    >
                      <h4>{job.title}</h4>
                      <p>{job.company}</p>
                      <p>{job.location || "Location not specified"}</p>

                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "10px",
                          marginTop: "12px",
                        }}
                      >
                        {savedJobLink && (
                          <a
                            className="recommendation-link"
                            href={savedJobLink}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            View Job & Apply
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() => handleTrackApplication(job)}
                          disabled={
                            trackedJobIds.has(String(job.jobId)) ||
                            trackingJobId === String(job.jobId)
                          }
                          style={{
                            padding: "10px 16px",
                            border: "1px solid #0f766e",
                            borderRadius: "6px",
                            background: trackedJobIds.has(String(job.jobId))
                              ? "#e5e7eb"
                              : "#0f766e",
                            color: trackedJobIds.has(String(job.jobId))
                              ? "#374151"
                              : "#ffffff",
                            cursor: trackedJobIds.has(String(job.jobId))
                              ? "not-allowed"
                              : "pointer",
                          }}
                        >
                          {trackedJobIds.has(String(job.jobId))
                            ? "Tracking"
                            : trackingJobId === String(job.jobId)
                              ? "Adding..."
                              : "Track Application"}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRemoveSavedJob(job.jobId)}
                          disabled={isRemoving}
                          style={{
                            padding: "10px 16px",
                            border: "1px solid #dc2626",
                            borderRadius: "6px",
                            background: "#ffffff",
                            color: "#dc2626",
                            cursor: isRemoving ? "not-allowed" : "pointer",
                          }}
                        >
                          {isRemoving ? "Removing..." : "Remove"}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </article>

          <article className="candidate-panel" id="applications">
            <div className="candidate-panel-heading">
              <div>
                <h3>My Applications</h3>
                <p>Monitor and update the progress of your job applications.</p>
              </div>
              <span>{applications.length} Tracked</span>
            </div>

            {applicationsMessage && (
              <p role="status" style={{ color: "green", marginBottom: "12px" }}>
                {applicationsMessage}
              </p>
            )}
            {applicationsError && (
              <p role="alert" style={{ color: "red", marginBottom: "12px" }}>
                {applicationsError}
              </p>
            )}

            {applicationsLoading ? (
              <div className="candidate-empty-state">
                <p>Loading your applications...</p>
              </div>
            ) : applications.length === 0 ? (
              <div className="candidate-empty-state">
                <h4>No applications tracked yet</h4>
                <p>
                  Select Track Application on a recommended or saved job to add it here.
                </p>
              </div>
            ) : (
              <div className="saved-job-list">
                {applications.map((application) => {
                  const applicationLink =
                    application.applicationUrl || application.jobUrl;
                  const isUpdating =
                    updatingApplicationId === application._id;
                  const isDeleting =
                    deletingApplicationId === application._id;

                  return (
                    <article
                      className="saved-job-card"
                      key={application._id}
                      style={{
                        padding: "16px",
                        marginTop: "12px",
                        border: "1px solid #e2e8f0",
                        borderRadius: "8px",
                      }}
                    >
                      <h4>{application.title}</h4>
                      <p>{application.company}</p>
                      <p>{application.location || "Location not specified"}</p>
                      <p>
                        Applied:{" "}
                        {application.dateApplied
                          ? new Date(application.dateApplied).toLocaleDateString()
                          : "Date not available"}
                      </p>

                      <label style={{ display: "block", marginTop: "12px" }}>
                        Application Status
                        <select
                          value={application.status || "Applied"}
                          onChange={(e) =>
                            handleUpdateApplication(application._id, {
                              status: e.target.value,
                            })
                          }
                          disabled={isUpdating}
                          style={{
                            display: "block",
                            width: "100%",
                            maxWidth: "260px",
                            padding: "9px",
                            marginTop: "6px",
                          }}
                        >
                          <option value="Applied">Applied</option>
                          <option value="Interview">Interview</option>
                          <option value="Rejected">Rejected</option>
                          <option value="Offer">Offer</option>
                        </select>
                      </label>

                      <label style={{ display: "block", marginTop: "12px" }}>
                        Notes
                        <textarea
                          value={application.notes || ""}
                          onChange={(e) =>
                            setApplications((previous) =>
                              previous.map((item) =>
                                item._id === application._id
                                  ? { ...item, notes: e.target.value }
                                  : item
                              )
                            )
                          }
                          rows={2}
                          maxLength={2000}
                          placeholder="Add interview details, follow-up reminders, or other notes"
                          style={{
                            display: "block",
                            width: "100%",
                            marginTop: "6px",
                            padding: "9px",
                            boxSizing: "border-box",
                          }}
                        />
                      </label>

                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "10px",
                          marginTop: "12px",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateApplication(application._id, {
                              notes: application.notes || "",
                            })
                          }
                          disabled={isUpdating}
                        >
                          {isUpdating ? "Saving..." : "Save Notes"}
                        </button>

                        {applicationLink && (
                          <a
                            className="recommendation-link"
                            href={applicationLink}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            View Job
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            handleDeleteApplication(application._id)
                          }
                          disabled={isDeleting}
                          style={{
                            border: "1px solid #dc2626",
                            color: "#dc2626",
                            background: "#ffffff",
                          }}
                        >
                          {isDeleting ? "Removing..." : "Remove"}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </article>
        </section>

        <section
          className="candidate-panel candidate-section"
          id="notifications"
        >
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