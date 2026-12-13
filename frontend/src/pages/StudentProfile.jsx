import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../Dashboard.css";
import { apiRequest } from "../api";
import DateOfBirthPicker from "../components/DateOfBirthPicker";
import LogoutConfirmation from "../components/LogoutConfirmation";
import { getStudentProfile, getStudentSession, saveStudentProfile } from "../elevantaData";

const PROFILE_FIELDS = [
  "fullName",
  "email",
  "dateOfBirth",
  "phone",
  "location",
  "college",
  "degree",
  "cgpa",
  "backlogs",
  "skills",
  "projects",
  "certifications",
];

function isValidDateOfBirth(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || "");
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month &&
    date.getUTCDate() === day
  );
}

function StudentProfile() {
  const session = useMemo(() => getStudentSession(), []);
  const navigate = useNavigate();
  const [profile, setProfile] = useState(() => getStudentProfile(session));
  const [message, setMessage] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let isCurrent = true;

    apiRequest("/auth/profile", { token: session.token })
      .then((result) => {
        if (!result.success) {
          throw new Error(result.message || "Unable to load your profile.");
        }
        if (!isCurrent || !result.profile) return;

        setProfile((current) => ({ ...current, ...result.profile }));
        saveStudentProfile(
          { ...getStudentProfile(session), ...result.profile },
          session,
        );
      })
      .catch((requestError) => {
        if (isCurrent) {
          setMessage({
            type: "error",
            text: `Unable to load your saved profile: ${requestError.message}`,
          });
        }
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [session]);

  const update = (field, value) => {
    setProfile((current) => ({ ...current, [field]: value }));
    setMessage(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage(null);

    if (!profile.fullName?.trim()) {
      setMessage({ type: "error", text: "Full name is required." });
      return;
    }
    if (profile.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email.trim())) {
      setMessage({ type: "error", text: "Enter a valid email address." });
      return;
    }
    if (profile.phone?.trim() && profile.phone.replace(/\D/g, "").length < 7) {
      setMessage({ type: "error", text: "Enter a valid phone number." });
      return;
    }
    if (profile.dateOfBirth && !isValidDateOfBirth(profile.dateOfBirth)) {
      setMessage({ type: "error", text: "Enter a valid date of birth." });
      return;
    }
    if (profile.dateOfBirth && profile.dateOfBirth > new Date().toISOString().slice(0, 10)) {
      setMessage({ type: "error", text: "Date of birth cannot be in the future." });
      return;
    }
    if (profile.cgpa !== undefined && String(profile.cgpa).trim() !== "") {
      const cgpaValue = Number(profile.cgpa);
      if (Number.isNaN(cgpaValue) || cgpaValue < 0 || cgpaValue > 10) {
        setMessage({ type: "error", text: "CGPA must be between 0 and 10." });
        return;
      }
    }
    if (profile.backlogs !== undefined && String(profile.backlogs).trim() !== "") {
      const backlogsValue = Number(profile.backlogs);
      if (!Number.isInteger(backlogsValue) || backlogsValue < 0) {
        setMessage({ type: "error", text: "Backlogs must be 0 or a positive whole number." });
        return;
      }
    }

    setIsSaving(true);
    try {
      const result = await apiRequest("/auth/profile", {
        method: "PUT",
        token: session.token,
        body: Object.fromEntries(
          PROFILE_FIELDS.map((field) => [field, String(profile[field] ?? "")]),
        ),
      });
      if (!result.success || !result.profile) {
        throw new Error(result.message || "The profile could not be saved.");
      }

      saveStudentProfile(result.profile, session);
      navigate("/student-dashboard", {
        replace: true,
        state: { profileSaved: true },
      });
    } catch (requestError) {
      setMessage({ type: "error", text: requestError.message });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <h2>Elevanta</h2>
        <nav>
          <Link to="/student-dashboard">Dashboard</Link>
          <Link to="/student-profile" className="active">My Profile</Link>
          <Link to="/find-jobs">Find Jobs</Link>
          <Link to="/my-applications">My Applications</Link>
          <Link to="/ats-tracker">ATS Resume Tracker</Link>
        </nav>
        <LogoutConfirmation sessionKey="elevantaSession" />
      </aside>
      <main className="dashboard-main profile-main">
        <header className="dashboard-header">
          <div>
            <h1>My Profile</h1>
            <p>Complete your profile to discover suitable opportunities.</p>
          </div>
        </header>
        <div className="dashboard-panel profile-panel">
          <form onSubmit={handleSubmit} className="profile-form" noValidate>
            {isLoading && <p className="profile-loading" role="status">Loading your saved profile...</p>}
            <fieldset className="profile-fields" disabled={isLoading || isSaving}>
              <div className="form-grid">
                <div>
                  <label htmlFor="profile-full-name">Full Name</label>
                  <input id="profile-full-name" type="text" value={profile.fullName || ""} onChange={(event) => update("fullName", event.target.value)} placeholder="Enter your full name" />
                </div>
                <div>
                  <label htmlFor="profile-email">Email Address</label>
                  <input id="profile-email" type="email" value={profile.email || ""} onChange={(event) => update("email", event.target.value)} placeholder="Enter email" />
                </div>
                <div className="date-of-birth-field">
                  <label id="profile-date-of-birth-label">Date of Birth</label>
                  <DateOfBirthPicker
                    key={profile.dateOfBirth || "empty"}
                    value={profile.dateOfBirth || ""}
                    onChange={(value) => update("dateOfBirth", value)}
                  />
                </div>
                <div>
                  <label htmlFor="profile-phone">Phone Number</label>
                  <input id="profile-phone" type="tel" value={profile.phone || ""} onChange={(event) => update("phone", event.target.value)} placeholder="Enter phone number" />
                </div>
                <div>
                  <label htmlFor="profile-location">Location</label>
                  <input id="profile-location" type="text" value={profile.location || ""} onChange={(event) => update("location", event.target.value)} placeholder="Enter your location" />
                </div>
                <div>
                  <label htmlFor="profile-college">College Name</label>
                  <input id="profile-college" type="text" value={profile.college || ""} onChange={(event) => update("college", event.target.value)} placeholder="Enter college name" />
                </div>
                <div>
                  <label htmlFor="profile-degree">Degree</label>
                  <input id="profile-degree" type="text" value={profile.degree || ""} onChange={(event) => update("degree", event.target.value)} placeholder="e.g. BCA, BSc, BE" />
                </div>
                <div>
                  <label htmlFor="profile-cgpa">CGPA</label>
                  <input id="profile-cgpa" type="number" min="0" max="10" step="0.01" value={profile.cgpa || ""} onChange={(event) => update("cgpa", event.target.value)} placeholder="Enter CGPA" />
                </div>
              </div>

              <label htmlFor="profile-backlogs">Backlogs</label>
              <input id="profile-backlogs" type="number" min="0" value={profile.backlogs || ""} onChange={(event) => update("backlogs", event.target.value)} placeholder="Number of backlogs" />

              <label htmlFor="profile-skills">Skills</label>
              <textarea id="profile-skills" value={profile.skills || ""} onChange={(event) => update("skills", event.target.value)} placeholder="Enter your technical skills" rows="3" />

              <label htmlFor="profile-projects">Projects</label>
              <textarea id="profile-projects" value={profile.projects || ""} onChange={(event) => update("projects", event.target.value)} placeholder="Describe your projects" rows="3" />

              <label htmlFor="profile-certifications">Certifications</label>
              <textarea id="profile-certifications" value={profile.certifications || ""} onChange={(event) => update("certifications", event.target.value)} placeholder="Enter your certifications" rows="3" />
            </fieldset>
            {message && (
              <p className={message.type === "success" ? "form-success" : "form-error"} role={message.type === "error" ? "alert" : "status"}>
                {message.text}
              </p>
            )}
            <button type="submit" className="apply-btn" disabled={isLoading || isSaving}>
              {isLoading ? "Loading profile..." : isSaving ? "Saving profile..." : "Save Profile"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

export default StudentProfile;
