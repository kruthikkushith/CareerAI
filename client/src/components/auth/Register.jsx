
import { useState } from "react";
import { Link } from "react-router-dom";
import "./Auth.css";

import { API_URL } from "../../config/api.js";

function Register() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Registration failed.");
      }

      setSuccess(
        data.message || "Account created successfully! You can now sign in."
      );

      setName("");
      setEmail("");
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(
        err.message || "Unable to connect to the server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-brand">
        Career<span>AI</span>
      </div>

      <div className="auth-container">
        <div className="auth-left">
          <div className="auth-left-content">
            <span className="auth-tagline">START YOUR JOURNEY</span>

            <h1>Your next opportunity starts here.</h1>

            <p>
              Create your CareerAI account to discover jobs, understand
              your strengths and build a career that matches your goals.
            </p>

            <div className="auth-feature-list">
              <div className="auth-feature">
                <span className="auth-feature-icon">✓</span>
                Discover opportunities
              </div>

              <div className="auth-feature">
                <span className="auth-feature-icon">✓</span>
                Get personalized career insights
              </div>

              <div className="auth-feature">
                <span className="auth-feature-icon">✓</span>
                Manage your applications
              </div>
            </div>
          </div>
        </div>

        <div className="auth-right">
          <div className="login-form-wrapper">
            <div className="login-heading">
              <h2>Create account</h2>
              <p>Join CareerAI and take the next step in your career.</p>
            </div>

            <form className="auth-form" onSubmit={handleRegister}>
              <div className="auth-input-group">
                <label htmlFor="register-name">Full name</label>

                <input
                  type="text"
                  id="register-name"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  minLength={2}
                  maxLength={60}
                />
              </div>

              <div className="auth-input-group">
                <label htmlFor="register-email">Email address</label>

                <input
                  type="email"
                  id="register-email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="auth-input-group">
                <label htmlFor="register-password">Password</label>

                <div className="password-input-wrapper">
                  <input
                    type={showPassword ? "text" : "password"}
                    id="register-password"
                    placeholder="Create a password (min. 8 characters)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={8}
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <div className="auth-input-group">
                <label htmlFor="register-confirm-password">
                  Confirm password
                </label>

                <div className="password-input-wrapper">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    id="register-confirm-password"
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    minLength={8}
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                  >
                    {showConfirmPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <label className="remember-option">
                <input type="checkbox" required />
                <span>
                  I agree to the Terms of Service and Privacy Policy.
                </span>
              </label>

              {error && (
                <p role="alert" style={{ color: "#d93025", fontSize: "13px" }}>
                  {error}
                </p>
              )}

              {success && (
                <p
                  role="status"
                  style={{ color: "#188038", fontSize: "13px" }}
                >
                  {success}
                </p>
              )}

              <button
                type="submit"
                className="auth-submit-btn"
                disabled={loading}
              >
                {loading ? "Creating Account..." : "Create Account"}
              </button>
            </form>

            <div className="auth-divider">
              <span>OR</span>
            </div>

            <p className="auth-switch">
              Already have an account? <Link to="/login">Sign in</Link>
            </p>

            <p className="auth-terms">
              Your account will be registered with Candidate access.
            </p>
          </div>
        </div>
      </div>

      <footer className="auth-footer">
        © 2026 CareerAI. All rights reserved.
      </footer>
    </div>
  );
}

export default Register;
