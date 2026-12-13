import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import "../Auth.css";
import { apiRequest } from "../api";
import { writeStorage } from "../elevantaData";

function CompanyLogin() {
  const location = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: location.state?.email || "", password: "" });
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) || form.password.length < 8) {
      setError("Enter a valid company email and a password of at least 8 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await apiRequest("/auth/login", {
        method: "POST",
        body: { email: form.email.trim(), password: form.password },
      });
      if (result.user?.role !== "company") {
        setError("This account is not registered as a company.");
        return;
      }

      writeStorage("elevantaCompanySession", {
        role: result.user.role,
        companyId: result.user.id,
        email: result.user.email,
        name: result.user.name,
        token: result.token,
      });
      navigate("/company-dashboard");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Company Portal</h1>
        <p>Login to manage your recruitment activities</p>
        {location.state?.registrationSuccess && (
          <p className="form-success" role="status">
            Registration successful! Please log in with your new account.
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <label>Company Email</label>
          <input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="Enter your company email" required />

          <label>Password</label>
          <input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="Enter your password" required />

          {error && <p className="form-error" role="alert">{error}</p>}
          <p className="demo-note">Sign in with your company account to access backend job and interview management.</p>
          <button type="submit" disabled={isSubmitting}>{isSubmitting ? "Signing in..." : "Login"}</button>
        </form>

        <p className="auth-footer">
          New to Elevanta? <Link to="/company-register">Register your company</Link>
        </p>
        <Link to="/">Back to Home</Link>
      </div>
    </div>
  );
}

export default CompanyLogin;
