import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import "../Auth.css";
import { apiRequest } from "../api";
import { writeStorage } from "../elevantaData";

function StudentLogin() {
  const location = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: location.state?.email || "", password: "" });
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) || form.password.length < 8) {
      setError("Enter a valid email and a password of at least 8 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await apiRequest("/auth/login", {
        method: "POST",
        body: { email: form.email.trim(), password: form.password },
      });
      if (result.user?.role !== "student") {
        setError("This account is not registered as a student.");
        return;
      }

      writeStorage("elevantaSession", {
        role: result.user.role,
        studentId: result.user.id,
        email: result.user.email,
        name: result.user.name,
        token: result.token,
      });
      navigate("/student-dashboard");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Welcome Back!</h1>
        <p>Login to your Elevanta student account</p>
        {location.state?.registrationSuccess && (
          <p className="form-success" role="status">
            Registration successful! Please log in with your new account.
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <label>Email Address</label>
          <input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="Enter your email" required />

          <label>Password</label>
          <input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="Enter your password" required />

          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" disabled={isSubmitting}>{isSubmitting ? "Signing in..." : "Login"}</button>
        </form>
        <p className="demo-note">Sign in with your student account to access your applications and interviews.</p>

        <p className="auth-footer">
          Don't have an account? <Link to="/student-register">Register</Link>
        </p>
        <Link to="/">Back to Home</Link>
      </div>
    </div>
  );
}

export default StudentLogin;
