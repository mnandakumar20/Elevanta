import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../Auth.css";
import { writeStorage } from "../elevantaData";

function AdminLogin() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const handleSubmit = (event) => {
    event.preventDefault();
    setError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) || form.password.length < 6) {
      setError("Enter a valid admin email and a password of at least 6 characters.");
      return;
    }
    writeStorage("elevantaAdminSession", { email: form.email.trim(), role: "admin" });
    navigate("/admin-dashboard");
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Admin Portal</h1>
        <p>Authorized administrators only</p>

        <form onSubmit={handleSubmit} noValidate>
          <label>Admin Email</label>
          <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Enter admin email" required />

          <label>Password</label>
          <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Enter admin password" required />

          {error && <p className="form-error" role="alert">{error}</p>}
          <p className="demo-note">Demo admin access — use any valid email and 6-character password.</p>
          <button type="submit">Admin Login</button>
        </form>

        <Link to="/">Back to Home</Link>
      </div>
    </div>
  );
}

export default AdminLogin;
