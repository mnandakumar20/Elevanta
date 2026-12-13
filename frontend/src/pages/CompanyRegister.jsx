import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../Auth.css";
import { apiRequest } from "../api";
import { readStorage, writeStorage } from "../elevantaData";

function CompanyRegister() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", website: "", phone: "", password: "", confirmPassword: "" });
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");
    if (!form.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) || form.password.length < 8) {
      setMessage("Enter a company name, valid email, and password of at least 8 characters.");
      return;
    }
    if (form.phone.replace(/\D/g, "").length < 7) {
      setMessage("Enter a valid contact number.");
      return;
    }
    if (form.website.trim() && !/^https?:\/\/.+/i.test(form.website.trim())) {
      setMessage("Company website must start with http:// or https://.");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setMessage("The passwords do not match.");
      return;
    }
    setIsSubmitting(true);
    try {
      const result = await apiRequest("/auth/register", {
        method: "POST",
        body: {
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          role: "company",
        },
      });
      if (result.user?.role !== "company") {
        throw new Error("Company account was created, but the account details could not be loaded.");
      }

      const account = {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        website: form.website.trim(),
        phone: form.phone.trim(),
      };
      const accounts = readStorage("elevantaCompanyAccounts", []);
      accounts.push(account);
      writeStorage("elevantaCompanyAccounts", accounts);
      localStorage.removeItem("elevantaCompanySession");
      navigate("/company-login", {
        replace: true,
        state: { registrationSuccess: true, email: account.email },
      });
    } catch (requestError) {
      setMessage(requestError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Register Your Company</h1>
        <p>Join Elevanta and discover talented candidates</p>

        <form onSubmit={handleSubmit} noValidate>
          <label>Company Name</label>
          <input type="text" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Enter company name" required />

          <label>Official Email</label>
          <input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="Enter official email" required />

          <label>Company Website</label>
          <input type="url" value={form.website} onChange={(event) => setForm({ ...form, website: event.target.value })} placeholder="https://yourcompany.com" />

          <label>Contact Number</label>
          <input type="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="Enter contact number" required />

          <label>Password</label>
          <input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="Create a password" required />

          <label>Confirm Password</label>
          <input type="password" value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} placeholder="Confirm your password" required />

          {message && <p className="form-error" role="alert">{message}</p>}
          <p className="demo-note">Your account is registered with the Elevanta backend. Contact details remain in this browser.</p>
          <button type="submit" disabled={isSubmitting}>{isSubmitting ? "Creating account..." : "Register Company"}</button>
        </form>

        <p className="auth-footer">
          Already registered? <Link to="/company-login">Login</Link>
        </p>
        <Link to="/">Back to Home</Link>
      </div>
    </div>
  );
}

export default CompanyRegister;
