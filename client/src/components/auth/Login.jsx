
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Auth.css";

import { API_URL } from "../../config/api.js";

function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed. Please try again.");
      }

      // Save the authentication token
      const storage = rememberMe ? localStorage : sessionStorage;
      storage.setItem("careerai_token", data.token);
      storage.setItem("careerai_user", JSON.stringify(data.user));

      // Navigate according to the user's role
      if (data.user.role === "ADMIN") {
        navigate("/admin");
      } else {
        navigate("/candidate");
      }
    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = (e) => {
    e.preventDefault();
    setMessage(
      "Password reset is not available yet. Please contact the administrator if you cannot access your account."
 
    );
    setError("");
  };

  return (
    <div className="auth-page">
      <div className="auth-brand">
        Career<span>AI</span>
      </div>

      <div className="auth-container">
        <div className="auth-left">
          <div className="auth-left-content">
            <span className="auth-tagline">YOUR CAREER. YOUR FUTURE.</span>

            <h1>
              Find opportunities.
              <br />
              Build your future.
            </h1>

            <p>
              Discover jobs that match your skills, explore new career
              possibilities and take the next step in your professional journey.
            </p>

            <div className="auth-feature-list">
              <div className="auth-feature">
                <span className="auth-feature-icon">✓</span>
                AI-powered career recommendations
              </div>

              <div className="auth-feature">
                <span className="auth-feature-icon">✓</span>
                Smart resume insights
              </div>

              <div className="auth-feature">
                <span className="auth-feature-icon">✓</span>
                Track your job applications
              </div>
            </div>
          </div>
        </div>

        <div className="auth-right">
          <div className="login-form-wrapper">
            <div className="login-heading">
              <h2>Welcome back</h2>
              <p>Sign in to continue to your CareerAI account.</p>
            </div>

            <form className="auth-form" onSubmit={handleLogin}>
              <div className="auth-input-group">
                <label htmlFor="login-email">Email address</label>

                <input
                  type="email"
                  id="login-email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="auth-input-group">
                <label htmlFor="login-password">Password</label>

                <div className="password-input-wrapper">
                  <input
                    type={showPassword ? "text" : "password"}
                    id="login-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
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

              <div className="auth-form-options">
                <label className="remember-option">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <span>Remember me</span>
                </label>

                <a href="#forgot-password" onClick={handleForgotPassword}>
                  Forgot password?
                </a>
              </div>

              {error && (
                <p role="alert" style={{ color: "#d93025", fontSize: "13px" }}>
                  {error}
                </p>
              )}

              {message && (
                <p role="status" style={{ color: "#6558e8", fontSize: "13px" }}>
                  {message}
                </p>
              )}

              <button
                type="submit"
                className="auth-submit-btn"
                disabled={loading}
              >
                {loading ? "Signing In..." : "Sign In"}
              </button>
            </form>

            <div className="auth-divider">
              <span>OR</span>
            </div>

            <p className="auth-switch">
              Don't have an account? <Link to="/register">Create account</Link>
            </p>

            <p className="auth-terms">
              By continuing, you agree to CareerAI's Terms of Service
              and Privacy Policy.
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

export default Login;
