import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../Auth.css";
import { apiRequest } from "../api";
import { readStorage, saveStudentProfile, writeStorage } from "../elevantaData";

function StudentRegister() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirmPassword: "" });
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");
    if (!form.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) || form.password.length < 8) {
      setMessage("Enter your name, a valid email, and a password of at least 8 characters.");
      return;
    }
    if (form.phone.replace(/\D/g, "").length < 7) {
      setMessage("Enter a valid phone number.");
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
          role: "student",
        },
      });
      if (result.user?.role !== "student") {
        throw new Error("Student account was created, but the account details could not be loaded.");
      }

      const account = {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        phone: form.phone.trim(),
      };
      const accounts = readStorage("elevantaStudentAccounts", []);
      accounts.push(account);
      writeStorage("elevantaStudentAccounts", accounts);

      const profile = {
        studentId: account.id,
        fullName: account.name,
        email: account.email,
        phone: account.phone,
      };
      saveStudentProfile(profile, {
        role: "student",
        studentId: account.id,
        email: account.email,
        name: account.name,
      });
      localStorage.removeItem("elevantaSession");
      navigate("/student-login", {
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
        <h1>Create Student Account</h1>
        <p>Start your career journey with Elevanta</p>

        <form onSubmit={handleSubmit} noValidate>
          <label>Full Name</label>
          <input type="text" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Enter your full name" required />

          <label>Email Address</label>
          <input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="Enter your email" required />

          <label>Phone Number</label>
          <input type="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="Enter your phone number" required />

          <label>Password</label>
          <input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="Create a password" required />

          <label>Confirm Password</label>
          <input type="password" value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} placeholder="Confirm your password" required />

          {message && <p className="form-error" role="alert">{message}</p>}
          <p className="demo-note">Your account is registered with the Elevanta backend. Profile extras remain in this browser.</p>
          <button type="submit" disabled={isSubmitting}>{isSubmitting ? "Creating account..." : "Create Account"}</button>
        </form>

        <p className="auth-footer">
          Already registered? <Link to="/student-login">Login</Link>
        </p>
        <Link to="/">Back to Home</Link>
      </div>
    </div>
  );
}

export default StudentRegister;
