import { Fragment, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import "../Dashboard.css";
import BackendJobsPanel from "../components/BackendJobsPanel";
import LogoutConfirmation from "../components/LogoutConfirmation";
import { createRecordId, getAllJobs, getApplications, getStudentProfile, getStudentSession, isApplicationForStudent, writeStorage } from "../elevantaData";

function FindJobs() {
  const routerLocation = useLocation();
  const [jobs] = useState(() => getAllJobs());
  const [selectedJob, setSelectedJob] = useState(() => {
    const selectedId = routerLocation.state?.selectedJobId;
    return selectedId ? jobs.find((item) => item.id === selectedId) || null : null;
  });
  const [appliedJobs, setAppliedJobs] = useState(getApplications);
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("All");
  const [category, setCategory] = useState("All");
  const [notice, setNotice] = useState("");
  const session = getStudentSession();
  const profile = getStudentProfile(session);

  const filteredJobs = useMemo(() => jobs.filter((job) => {
    const query = search.toLowerCase();
    const matchesSearch = !query || [job.role, job.company, job.skills].join(" ").toLowerCase().includes(query);
    return matchesSearch && (location === "All" || job.location === location) && (category === "All" || job.category === category);
  }), [jobs, search, location, category]);

  const hasApplied = (jobId) =>
    appliedJobs.some((application) => application.jobId === jobId && isApplicationForStudent(application, session));

  const applyToJob = (job) => {
    const latestApplications = getApplications();
    if (latestApplications.some((application) => application.jobId === job.id && isApplicationForStudent(application, session))) {
      setAppliedJobs(latestApplications);
      return;
    }
    const application = {
      id: createRecordId("app"),
      jobId: job.id,
      companyId: job.companyId || "",
      companyEmail: job.companyEmail || "",
      role: job.role,
      company: job.company,
      location: job.location,
      type: job.type,
      studentId: session.studentId || "",
      studentEmail: session.email || "",
      studentName: profile.fullName || session.name || "Student",
      status: "Application Submitted",
      appliedAt: new Date().toISOString(),
    };
    const updated = [...latestApplications, application];
    setAppliedJobs(updated);
    writeStorage("elevantaApplications", updated);
    setNotice(`Application submitted for ${job.role}.`);
  };

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <h2>Elevanta</h2>

        <nav>
          <Link to="/student-dashboard">Dashboard</Link>
          <Link to="/student-profile">My Profile</Link>
          <Link to="/find-jobs" className="active">Find Jobs</Link>
          <Link to="/my-applications">My Applications</Link>
          <Link to="/ats-tracker">ATS Resume Tracker</Link>
        </nav>

        <LogoutConfirmation sessionKey="elevantaSession" />
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <h1>Find Jobs</h1>
          <p>Browse live company vacancies and sample listings in their separate sections below.</p>
          <span className="demo-badge">Sample listings are demos; backend job listings are live vacancies.</span>
        </header>

        <div className="dashboard-panel filter-panel">

  <div className="filter-group">
    <label htmlFor="jobSearch">Search Jobs</label>
    <input
      id="jobSearch"
      type="search"
      value={search}
      onChange={(e) => setSearch(e.target.value)}
      placeholder="Search role, company, or skill"
    />
  </div>

  <div className="filter-group">
    <label htmlFor="jobLocation">Location</label>
    <select
      id="jobLocation"
      value={location}
      onChange={(e) => setLocation(e.target.value)}
    >
      <option value="All">All Locations</option>
      {[...new Set(jobs.map((job) => job.location))].map((item) => (
        <option key={item} value={item}>{item}</option>
      ))}
    </select>
  </div>

  <div className="filter-group">
    <label htmlFor="jobCategory">Job Category</label>
    <select
      id="jobCategory"
      value={category}
      onChange={(e) => setCategory(e.target.value)}
    >
      <option value="All">All Categories</option>
      {[...new Set(jobs.map((job) => job.category))].map((item) => (
        <option key={item} value={item}>{item}</option>
      ))}
    </select>
  </div>

</div>

{notice && <p className="form-success notice" role="status">{notice}</p>}

        <BackendJobsPanel />

        {filteredJobs.length === 0 && (
          <div className="dashboard-panel empty-state">
            <h2>No matching jobs</h2>
            <p>Try a broader search or change your filters.</p>
          </div>
        )}

        {filteredJobs.map((job) => (
          <Fragment key={job.id}>
            <div className="dashboard-panel job-card">
              <h2>{job.role}</h2>
              <h3>{job.company}</h3>
              {job.source === "sample" && <span className="source-label">Sample listing</span>}

              <p>Location: {job.location}</p>
              <p>Employment: {job.type}</p>
              <p>Skills: {job.skills}</p>

              <div className="job-actions">
                <button
                  type="button"
                  className="view-btn"
                  onClick={() => setSelectedJob(job)}
                >
                  View Details
                </button>

                <button
                  type="button"
                  className="apply-btn"
                  disabled={hasApplied(job.id)}
                  onClick={() => applyToJob(job)}
                >
                  {hasApplied(job.id)
                    ? "Applied"
                    : "Apply Now"}
                </button>
              </div>
            </div>

            {selectedJob?.id === job.id && (
              <div className="dashboard-panel selected-job">
                <h2>{selectedJob.role}</h2>
                <h3>{selectedJob.company}</h3>
                <p>Location: {selectedJob.location}</p>
                <p>Employment: {selectedJob.type}</p>
                <p>Required Skills: {selectedJob.skills}</p>
                <p>{selectedJob.description}</p>

                <button type="button" className="view-btn" onClick={() => setSelectedJob(null)}>
                  Close Details
                </button>
              </div>
            )}
          </Fragment>
        ))}
      </main>
    </div>
  );
}

export default FindJobs;
