import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import "../Dashboard.css";
import { apiRequest } from "../api";
import BackendInterviewsPanel from "../components/BackendInterviewsPanel";
import LogoutConfirmation from "../components/LogoutConfirmation";
import { getAllJobs, getStudentAtsScore, getStudentProfile, getStudentSession } from "../elevantaData";

async function fetchAllPages(path, property, token) {
  const records = [];
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages) {
    const result = await apiRequest(`${path}?page=${page}&limit=100`, { token });
    if (
      !result.success ||
      !Array.isArray(result[property]) ||
      !Number.isInteger(result.pagination?.totalPages) ||
      result.pagination.totalPages < 0
    ) {
      throw new Error(`The backend returned an invalid ${property} response.`);
    }

    records.push(...result[property]);
    totalPages = result.pagination.totalPages;
    page += 1;
  }

  return records;
}

function StudentDashboard() {
  const location = useLocation();
  const session = getStudentSession();
  const token = session.token;
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const mobileNavButtonRef = useRef(null);
  const mobileNavRef = useRef(null);
  const profile = getStudentProfile(session);
  const jobs = getAllJobs();
  const ats = getStudentAtsScore(session);
  const [counts, setCounts] = useState(null);
  const [interviews, setInterviews] = useState([]);
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState("");
  const displayName = profile.fullName || session.name;
  const fields = ["fullName", "email", "phone", "location", "college", "degree", "cgpa", "skills", "projects"];
  const completedFields = fields.filter((field) => String(profile[field] || "").trim()).length;
  const completion = Math.round((completedFields / fields.length) * 100);

  useEffect(() => {
    if (!isMobileNavOpen) return undefined;

    const firstLink = mobileNavRef.current?.querySelector("nav a[href]");
    firstLink?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsMobileNavOpen(false);
        mobileNavButtonRef.current?.focus();
        return;
      }

      if (event.key !== "Tab") return;
      const activeDialog = mobileNavRef.current?.querySelector(
        '[role="dialog"][aria-modal="true"]',
      );
      const focusContainer = activeDialog || mobileNavRef.current;
      const focusableElements = focusContainer?.querySelectorAll(
        "a[href], button:not([disabled])",
      );
      if (!focusableElements?.length) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      const focusIsOutside = !focusContainer.contains(document.activeElement);
      if (event.shiftKey && (document.activeElement === firstElement || focusIsOutside)) {
        event.preventDefault();
        lastElement.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === lastElement || focusIsOutside)
      ) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isMobileNavOpen]);

  const closeMobileNav = () => {
    setIsMobileNavOpen(false);
    mobileNavButtonRef.current?.focus();
  };

  useEffect(() => {
    let active = true;
    let requestPending = false;

    const loadStatistics = async () => {
      if (!token) {
        setCounts(null);
        setInterviews([]);
        setStatsError("Sign in with a backend student account to load live application statistics.");
        setIsLoadingStats(false);
        return;
      }
      if (requestPending) return;

      requestPending = true;
      setIsLoadingStats(true);
      setStatsError("");
      try {
        const [applications, liveInterviews] = await Promise.all([
          fetchAllPages("/applications/me", "applications", token),
          fetchAllPages("/interviews/me", "interviews", token),
        ]);
        if (!active) return;

        const scheduledApplicationIds = new Set(
          liveInterviews
            .filter((interview) => interview.status === "scheduled")
            .map((interview) =>
              typeof interview.application === "object"
                ? interview.application?._id
                : interview.application,
            )
            .filter(Boolean)
            .map(String),
        );

        setInterviews(liveInterviews);
        setCounts({
          total: applications.length,
          pending: applications.filter(
            (application) =>
              ["applied", "reviewing", "Application Submitted"].includes(application.status) ||
              (application.status === "interview" &&
                !scheduledApplicationIds.has(String(application._id))),
          ).length,
          interview: applications.filter((application) =>
            scheduledApplicationIds.has(String(application._id)),
          ).length,
          shortlisted: applications.filter(
            (application) => application.status === "shortlisted",
          ).length,
          rejected: applications.filter(
            (application) => application.status === "rejected",
          ).length,
        });
      } catch (error) {
        if (active) {
          setCounts(null);
          setInterviews([]);
          setStatsError(error.message);
        }
      } finally {
        requestPending = false;
        if (active) setIsLoadingStats(false);
      }
    };

    const handleFocus = () => {
      loadStatistics();
    };

    loadStatistics();
    window.addEventListener("focus", handleFocus);
    return () => {
      active = false;
      window.removeEventListener("focus", handleFocus);
    };
  }, [token, location.key]);

  const getCount = (key) => {
    if (counts) return counts[key];
    return isLoadingStats ? "…" : "—";
  };

  return (
    <div className="dashboard student-dashboard">
      {isMobileNavOpen && (
        <button
          type="button"
          className="dashboard-mobile-nav-overlay"
          aria-label="Close student navigation"
          onClick={closeMobileNav}
        />
      )}
      <aside
        className={`sidebar${isMobileNavOpen ? " mobile-navigation-open" : ""}`}
        id="student-dashboard-navigation"
        ref={mobileNavRef}
        aria-label="Student dashboard navigation"
      >
        <h2>Elevanta</h2>

        <nav onClick={closeMobileNav}>
          <Link to="/student-dashboard" className="active">Dashboard</Link>
          <Link to="/student-profile">My Profile</Link>
          <Link to="/find-jobs">Find Jobs</Link>
          <Link to="/my-applications">My Applications</Link>
          <Link to="/ats-tracker">ATS Resume Tracker</Link>
          <Link to="/ai-interview-prep">Interview Prep</Link>
        </nav>

        <LogoutConfirmation sessionKey="elevantaSession" />
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <h1>Student Dashboard</h1>
            <p>Welcome{displayName ? `, ${displayName}` : " to your career journey"}.</p>
            {location.state?.profileSaved && (
              <p className="form-success" role="status">Profile saved successfully.</p>
            )}
          </div>
          <button
            ref={mobileNavButtonRef}
            className="dashboard-mobile-nav-toggle"
            type="button"
            aria-label={isMobileNavOpen ? "Close student navigation" : "Open student navigation"}
            aria-expanded={isMobileNavOpen}
            aria-controls="student-dashboard-navigation"
            onClick={() => setIsMobileNavOpen((isOpen) => !isOpen)}
          >
            <span
              className={`dashboard-hamburger-icon${isMobileNavOpen ? " is-open" : ""}`}
              aria-hidden="true"
            >
              <span />
              <span />
              <span />
            </span>
          </button>
        </header>

        <section className="dashboard-stats">
          <div className="stat-card">
            <h3>Total Applications</h3>
            <h2>{getCount("total")}</h2>
          </div>

          <div className="stat-card">
            <h3>Pending</h3>
            <h2>{getCount("pending")}</h2>
          </div>

          <div className="stat-card">
            <h3>Interview</h3>
            <h2>{getCount("interview")}</h2>
          </div>

          <div className="stat-card">
            <h3>Shortlisted</h3>
            <h2>{getCount("shortlisted")}</h2>
          </div>

          <div className="stat-card">
            <h3>Rejected</h3>
            <h2>{getCount("rejected")}</h2>
          </div>
        </section>

        <BackendInterviewsPanel
          interviews={interviews}
          error={statsError}
          isLoading={isLoadingStats}
        />

        <section className="dashboard-content">
          <div className="dashboard-panel">
            <h2>Profile Completion</h2>
            <h1>{completion}%</h1>
            <div className="progress-track"><div className="progress-fill" style={{ width: `${completion}%` }} /></div>
            <p>Complete your profile to improve job recommendations.</p>
            <Link className="text-action" to="/student-profile">Complete profile →</Link>
          </div>

          <div className="dashboard-panel">
            <h2>ATS Resume Score</h2>
            <h1>{ats?.score ?? 0}/100</h1>
            <p>Upload your latest resume to improve your score.</p>
            <Link className="text-action" to="/ats-tracker">Open ATS Tracker →</Link>
          </div>
        </section>

        <section className="dashboard-panel">
          <div className="panel-heading">
            <h2>Recommended Jobs</h2>
            <Link className="text-action" to="/find-jobs">View all</Link>
          </div>
          {jobs.slice(0, 3).map((job) => (
            <div className="recommendation" key={job.id}>
              <div><strong>{job.role}</strong><p>{job.company} · {job.location}</p></div>
              <Link className="view-btn" to="/find-jobs" state={{ selectedJobId: job.id }}>View</Link>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}

export default StudentDashboard;
