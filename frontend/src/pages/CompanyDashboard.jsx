import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api";
import "../Dashboard.css";
import InterviewManagementPanel from "../components/InterviewManagementPanel";
import LogoutConfirmation from "../components/LogoutConfirmation";
import { createRecordId, getApplicationKey, getApplications, getCompanyJobs, getCompanySession, isJobOwnedByCompany, isSameApplication, writeStorage } from "../elevantaData";

const createEmptyJob = (companyName = "") => ({
  role: "",
  company: companyName,
  location: "",
  type: "Full Time",
  category: "Software",
  workMode: "onsite",
  skills: "",
  description: "",
});

function CompanyDashboard() {
  const companySession = getCompanySession();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const mobileNavButtonRef = useRef(null);
  const mobileNavRef = useRef(null);
  const defaultCompanyName = companySession.name || "";
  const [jobs, setJobs] = useState(getCompanyJobs);
  const [applications, setApplications] = useState(getApplications);
  const [form, setForm] = useState(() => createEmptyJob(defaultCompanyName));
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState(null);
  const [statistics, setStatistics] = useState(null);
  const [isLoadingStatistics, setIsLoadingStatistics] = useState(true);
  const [statisticsError, setStatisticsError] = useState("");
  const [isSavingJob, setIsSavingJob] = useState(false);
  const [liveJobsRefreshSignal, setLiveJobsRefreshSignal] = useState(0);
  const [statisticsRefreshSignal, setStatisticsRefreshSignal] = useState(0);

  const visibleJobs = jobs.filter((job) => isJobOwnedByCompany(job, companySession));
  const legacyUnownedCount = jobs.filter((job) => !job.companyId && !job.companyEmail).length;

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

  useEffect(() => {
    let active = true;

    async function loadCompanyStatistics() {
      if (!companySession.token) {
        setStatisticsError("Sign in with a backend company account to load live statistics.");
        setIsLoadingStatistics(false);
        return;
      }

      try {
        const result = await apiRequest("/jobs/company/dashboard-stats", {
          token: companySession.token,
        });
        if (!active) return;
        if (!result.success || !result.statistics) {
          throw new Error(result.message || "Unable to load company statistics.");
        }
        setStatistics(result.statistics);
        setStatisticsError("");
      } catch (error) {
        if (active) setStatisticsError(error.message);
      } finally {
        if (active) setIsLoadingStatistics(false);
      }
    }

    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void loadCompanyStatistics();
    };

    void loadCompanyStatistics();
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    const refreshInterval = window.setInterval(() => {
      if (document.visibilityState === "visible") void loadCompanyStatistics();
    }, 60_000);

    return () => {
      active = false;
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      window.clearInterval(refreshInterval);
    };
  }, [companySession.token, liveJobsRefreshSignal, statisticsRefreshSignal]);

  const closeMobileNav = () => {
    setIsMobileNavOpen(false);
    mobileNavButtonRef.current?.focus();
  };

  const saveJob = async (event) => {
    event.preventDefault();
    if (
      !form.role.trim() ||
      (editingId && !form.company.trim()) ||
      !form.location.trim() ||
      !form.skills.trim()
    ) {
      setMessage({ type: "error", text: "Job role, location, and required skills are needed." });
      return;
    }
    if (!form.description.trim()) {
      setMessage({ type: "error", text: "Enter a description for this job." });
      return;
    }

    const latestJobs = getCompanyJobs();
    const existingJob = editingId ? latestJobs.find((item) => item.id === editingId) : null;
    if (editingId && (!existingJob || !isJobOwnedByCompany(existingJob, companySession))) {
      setMessage({ type: "error", text: "You can only edit jobs owned by your company." });
      setEditingId(null);
      setForm(createEmptyJob(defaultCompanyName));
      return;
    }
    const job = {
      ...form,
      role: form.role.trim(),
      company: form.company.trim(),
      location: form.location.trim(),
      skills: form.skills.trim(),
      description: form.description.trim(),
      companyId: existingJob?.companyId || companySession.companyId || "",
      companyEmail: existingJob?.companyEmail || companySession.email || "",
      id: editingId || createRecordId("company"),
      source: "company",
    };

    if (editingId) {
      const updated = latestJobs.map((item) => (item.id === editingId ? job : item));
      setJobs(updated);
      writeStorage("elevantaCompanyJobs", updated);
      setForm(createEmptyJob(defaultCompanyName));
      setEditingId(null);
      setMessage({ type: "success", text: "Demo job updated successfully." });
      return;
    }

    if (!companySession.token) {
      setMessage({
        type: "error",
        text: "Sign in with a backend company account to publish a live job.",
      });
      return;
    }

    const jobType = {
      "Full Time": "full-time",
      "Part Time": "part-time",
      Internship: "internship",
      Contract: "contract",
    }[form.type];

    setIsSavingJob(true);
    setMessage(null);
    try {
      const result = await apiRequest("/jobs", {
        method: "POST",
        token: companySession.token,
        body: {
          title: form.role.trim(),
          description: form.description.trim(),
          location: form.location.trim(),
          jobType,
          workMode: form.workMode,
          requiredSkills: form.skills.split(",").map((skill) => skill.trim()).filter(Boolean),
          status: "active",
        },
      });
      if (!result.success || !result.job?._id) {
        throw new Error(result.message || "The job was not published.");
      }

      setForm(createEmptyJob(defaultCompanyName));
      setLiveJobsRefreshSignal((signal) => signal + 1);
      setMessage({ type: "success", text: "Live job published successfully." });
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setIsSavingJob(false);
    }
  };

  const editJob = (job) => {
    if (!isJobOwnedByCompany(job, companySession)) return;
    setEditingId(job.id);
    setForm({ ...createEmptyJob(defaultCompanyName), ...job });
    setMessage(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteJob = (job) => {
    if (!isJobOwnedByCompany(job, companySession)) return;
    if (!window.confirm(`Delete "${job.role}"?`)) return;
    const latestJobs = getCompanyJobs();
    const updated = latestJobs.filter((item) => item.id !== job.id);
    setJobs(updated);
    writeStorage("elevantaCompanyJobs", updated);
    if (editingId === job.id) {
      setEditingId(null);
      setForm(createEmptyJob(defaultCompanyName));
    }
    setMessage({ type: "success", text: "Job deleted." });
  };

  const updateStatus = (targetApplication, status) => {
    if (!visibleJobs.some((job) => job.id === targetApplication.jobId)) return;
    const latestApplications = getApplications();
    const currentApplication = latestApplications.find((item) => isSameApplication(item, targetApplication));
    if (!currentApplication) return;
    const updated = latestApplications.map((item) =>
      isSameApplication(item, targetApplication) ? { ...item, status } : item,
    );
    setApplications(updated);
    writeStorage("elevantaApplications", updated);
  };

  const companyApplications = applications.filter((application) => visibleJobs.some((job) => job.id === application.jobId));
  const statisticValue = (key) =>
    statistics?.[key] ?? (isLoadingStatistics ? "..." : "—");

  return (
    <div className="dashboard company-dashboard">
      {isMobileNavOpen && (
        <button
          type="button"
          className="dashboard-mobile-nav-overlay"
          aria-label="Close company navigation"
          onClick={closeMobileNav}
        />
      )}
      <aside
        className={`sidebar${isMobileNavOpen ? " mobile-navigation-open" : ""}`}
        id="company-dashboard-navigation"
        ref={mobileNavRef}
        aria-label="Company dashboard navigation"
      >
        <h2>Elevanta</h2>
        <nav onClick={closeMobileNav}>
          <Link to="/company-dashboard" className="active">Dashboard</Link>
          <a href="#post-job">Post a Job</a>
          <a href="#manage-jobs">Manage Jobs</a>
          <a href="#backend-interviews">Live Applications</a>
          <a href="#applicants">Demo Applications</a>
        </nav>
        <LogoutConfirmation sessionKey="elevantaCompanySession" />
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <h1>Company Dashboard</h1>
            <p>{companySession.name ? `${companySession.name} recruitment workspace` : "Manage your recruitment activities with Elevanta."}</p>
            <span className="demo-badge">Live backend jobs · separate demo listings</span>
          </div>
          <button
            ref={mobileNavButtonRef}
            className="dashboard-mobile-nav-toggle"
            type="button"
            aria-label={isMobileNavOpen ? "Close company navigation" : "Open company navigation"}
            aria-expanded={isMobileNavOpen}
            aria-controls="company-dashboard-navigation"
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
          <div className="stat-card"><h3>Jobs Posted</h3><h2>{statisticValue("jobsPosted")}</h2></div>
          <div className="stat-card"><h3>Total Applicants</h3><h2>{statisticValue("totalApplicants")}</h2></div>
          <div className="stat-card"><h3>Submitted Applications</h3><h2>{statisticValue("submittedApplications")}</h2></div>
          <div className="stat-card"><h3>Shortlisted Applications</h3><h2>{statisticValue("shortlistedApplications")}</h2></div>
        </section>
        {statisticsError && (
          <p className="form-error" role="status">
            Live dashboard statistics could not be refreshed: {statisticsError}
          </p>
        )}

        <section id="post-job" className="dashboard-panel">
          <h2>{editingId ? "Edit Demo Job Listing" : "Post a Live Job"}</h2>
          {!editingId && (
            <p className="backend-panel-note">
              Live jobs are saved to Elevanta and become available to students in Find Jobs.
            </p>
          )}
          <form className="profile-form" onSubmit={saveJob}>
            <div className="form-grid">
              <div><label>Job Role</label><input value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} placeholder="e.g. Frontend Developer" /></div>
              {editingId ? (
                <div><label>Company Name</label><input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="Company name" /></div>
              ) : (
                <div><label>Company Name</label><input value={companySession.name || "Your authenticated company"} readOnly /></div>
              )}
              <div><label>Location</label><input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="City or Remote" /></div>
              <div><label>Job Type</label><select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option>Full Time</option><option>Part Time</option><option>Internship</option><option>Contract</option></select></div>
              {!editingId ? (
                <div><label>Work Mode</label><select value={form.workMode} onChange={(e) => setForm({ ...form, workMode: e.target.value })}><option value="onsite">On-site</option><option value="hybrid">Hybrid</option><option value="remote">Remote</option></select></div>
              ) : (
                <div><label>Demo Job Category</label><select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}><option>Software</option><option>Data</option><option>Design</option><option>Business</option><option>Graduate</option></select></div>
              )}
              <div><label>Required Skills</label><input value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="React, SQL, Communication" /></div>
            </div>
            <label>Description</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows="3" placeholder="Brief role description" />
            {message && <p className={message.type === "success" ? "form-success" : "form-error"}>{message.text}</p>}
            <button type="submit" className="apply-btn" disabled={isSavingJob}>{isSavingJob ? "Publishing..." : editingId ? "Save Demo Changes" : "Publish Job"}</button>
            {editingId && <button type="button" className="view-btn" onClick={() => { setEditingId(null); setForm(createEmptyJob(defaultCompanyName)); setMessage(null); }}>Cancel</button>}
          </form>
        </section>

        <InterviewManagementPanel
          refreshSignal={liveJobsRefreshSignal}
          onApplicationsChange={() =>
            setStatisticsRefreshSignal((signal) => signal + 1)
          }
        />

        <section id="manage-jobs" className="dashboard-panel">
          <h2>Manage Demo Job Listings</h2>
          {legacyUnownedCount > 0 && (
            <p className="ats-note">
              {legacyUnownedCount} legacy demo job(s) without an owner ID are preserved in job listings and Admin Dashboard, and are not editable here.
            </p>
          )}
          {visibleJobs.length === 0 ? <p>No company jobs posted yet.</p> : visibleJobs.map((job) => (
            <div className="manage-row" key={job.id}>
              <div><strong>{job.role}</strong><p>{job.location} · {job.type}</p></div>
              <div className="job-actions"><button type="button" className="view-btn" onClick={() => editJob(job)}>Edit</button><button type="button" className="danger-btn" onClick={() => deleteJob(job)}>Delete</button></div>
            </div>
          ))}
        </section>

        <section id="applicants" className="dashboard-panel">
          <h2>Local Demo Applications</h2>
          <p className="backend-panel-note">
            These browser-only records cannot be used for persisted interview scheduling. Use the Live Applications section above for genuine backend applications.
          </p>
          {companyApplications.length === 0 ? <p>No applications for your demo jobs yet.</p> : companyApplications.map((application, index) => {
              const applicationKey = getApplicationKey(application, index);

              return (
                <div key={applicationKey}>
                  <div className="manage-row applicant-row">
                    <div>
                      <strong>{application.role}</strong>
                      <p>
                        {application.studentName ? `${application.studentName} · ` : ""}
                        {application.company} · {application.status}
                      </p>
                    </div>
                    <div className="applicant-controls">
                      <select
                        aria-label={`Application status for ${application.studentName || application.role}`}
                        value={application.status}
                        onChange={(e) => updateStatus(application, e.target.value)}
                      >
                        {application.status === "Interview" && <option disabled>Interview</option>}
                        <option>Application Submitted</option><option>Shortlisted</option><option>Rejected</option>
                      </select>
                    </div>
                  </div>
                </div>
              );
            })}
        </section>
      </main>
    </div>
  );
}

export default CompanyDashboard;
