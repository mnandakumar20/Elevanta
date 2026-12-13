import { useState } from "react";
import { Link } from "react-router-dom";
import "../Dashboard.css";
import BackendApplicationsPanel from "../components/BackendApplicationsPanel";
import LogoutConfirmation from "../components/LogoutConfirmation";
import { getApplicationKey, getApplications, getStudentSession, isApplicationForStudent, isSameApplication, writeStorage } from "../elevantaData";

function MyApplications() {
  const [applications, setApplications] = useState(getApplications);
  const session = getStudentSession();
  const studentApplications = applications.filter((item) => isApplicationForStudent(item, session));

  const withdraw = (target) => {
    if (!window.confirm("Withdraw this application?")) return;
    const latestApplications = getApplications();
    const updated = latestApplications.filter((item) => !isSameApplication(item, target));
    setApplications(updated);
    writeStorage("elevantaApplications", updated);
  };

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <h2>Elevanta</h2>

        <nav>
          <Link to="/student-dashboard">Dashboard</Link>
          <Link to="/student-profile">My Profile</Link>
          <Link to="/find-jobs">Find Jobs</Link>
          <Link to="/my-applications" className="active">My Applications</Link>
          <Link to="/ats-tracker">ATS Resume Tracker</Link>
        </nav>

        <LogoutConfirmation sessionKey="elevantaSession" />
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <h1>My Applications</h1>
          <p>Track the jobs you have applied for.</p>
        </header>

        <BackendApplicationsPanel />

        {studentApplications.length === 0 ? (
          <div className="dashboard-panel">
            <h2>No Applications Yet</h2>
            <p>Explore jobs and apply for opportunities.</p>
            <Link className="text-action" to="/find-jobs">Find Jobs →</Link>
          </div>
        ) : (
          <>
            <p className="backend-panel-note">
              These are local demo applications. Persisted interview details are shown only in the live applications and interviews panel above.
            </p>
            {studentApplications.map((job, index) => (
              <div className="dashboard-panel job-card" key={getApplicationKey(job, index)}>
                <h2>{job.role}</h2>
                <h3>{job.company}</h3>
                <p>Location: {job.location}</p>
                <p>Employment: {job.type}</p>
                <p>Status: <span className={`status status-${job.status?.toLowerCase().replaceAll(" ", "-")}`}>{job.status || "Application Submitted"}</span></p>
                {job.appliedAt && <p>Applied: {new Date(job.appliedAt).toLocaleDateString()}</p>}
                <button type="button" className="danger-btn" onClick={() => withdraw(job)}>Withdraw</button>
              </div>
            ))}
          </>
        )}
      </main>
    </div>
  );
}

export default MyApplications;
