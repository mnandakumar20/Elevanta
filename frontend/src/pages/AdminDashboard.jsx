import { useState } from "react";
import { Link } from "react-router-dom";
import "../Dashboard.css";
import { getApplicationKey, getApplications, getCompanyJobs, readStorage, writeStorage } from "../elevantaData";

function AdminDashboard() {
  const [students, setStudents] = useState(() => readStorage("elevantaStudentAccounts", []));
  const [companies, setCompanies] = useState(() => readStorage("elevantaCompanyAccounts", []));
  const applications = getApplications();
  const jobs = getCompanyJobs();

  const removeStudent = (target) => {
    if (!window.confirm("Remove this demo student account?")) return;
    const updated = students.filter((item) =>
      target.id && item.id ? item.id !== target.id : item.email !== target.email,
    );
    setStudents(updated);
    writeStorage("elevantaStudentAccounts", updated);
  };

  const removeCompany = (target) => {
    if (!window.confirm("Remove this demo company account?")) return;
    const updated = companies.filter((item) =>
      target.id && item.id ? item.id !== target.id : item.email !== target.email,
    );
    setCompanies(updated);
    writeStorage("elevantaCompanyAccounts", updated);
  };

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <h2>Elevanta Admin</h2>
        <nav>
          <Link to="/admin-dashboard" className="active">Dashboard</Link>
          <a href="#students">Students</a>
          <a href="#companies">Companies</a>
          <a href="#jobs">Jobs</a>
          <a href="#applications">Applications</a>
        </nav>
        <Link to="/" className="logout" onClick={() => localStorage.removeItem("elevantaAdminSession")}>Logout</Link>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <h1>Admin Dashboard</h1>
          <p>Monitor demo registrations and recruitment activity.</p>
          <span className="demo-badge">Sample/demo statistics — not live analytics</span>
        </header>

        <section className="dashboard-stats">
          <div className="stat-card"><h3>Students</h3><h2>{students.length}</h2></div>
          <div className="stat-card"><h3>Companies</h3><h2>{companies.length}</h2></div>
          <div className="stat-card"><h3>Company Jobs</h3><h2>{jobs.length}</h2></div>
          <div className="stat-card"><h3>Applications</h3><h2>{applications.length}</h2></div>
        </section>

        <section id="students" className="dashboard-panel">
          <h2>Demo Student Accounts</h2>
          {students.length === 0 ? <p>No registered demo students yet.</p> : students.map((student, index) => (
            <div className="manage-row" key={student.id || student.email || `student-${index}`}><div><strong>{student.name}</strong><p>{student.email}</p></div><button type="button" className="danger-btn" onClick={() => removeStudent(student)}>Remove</button></div>
          ))}
        </section>

        <section id="companies" className="dashboard-panel">
          <h2>Demo Company Accounts</h2>
          {companies.length === 0 ? <p>No registered demo companies yet.</p> : companies.map((company, index) => (
            <div className="manage-row" key={company.id || company.email || `company-${index}`}><div><strong>{company.name}</strong><p>{company.email}</p></div><button type="button" className="danger-btn" onClick={() => removeCompany(company)}>Remove</button></div>
          ))}
        </section>

        <section id="jobs" className="dashboard-panel">
          <h2>Company Job Overview</h2>
          {jobs.length === 0 ? <p>No company job listings posted.</p> : jobs.map((job, index) => <div className="manage-row" key={job.id || `job-${index}`}><div><strong>{job.role}</strong><p>{job.company} · {job.location}</p></div><span className="status status-application-submitted">{job.type}</span></div>)}
        </section>

        <section id="applications" className="dashboard-panel">
          <h2>Application Overview</h2>
          {applications.length === 0 ? <p>No applications submitted.</p> : applications.map((application, index) => <div className="manage-row" key={getApplicationKey(application, index)}><div><strong>{application.role}</strong><p>{application.studentName ? `${application.studentName} · ` : ""}{application.company} · {application.status || "Application Submitted"}</p></div></div>)}
        </section>
      </main>
    </div>
  );
}

export default AdminDashboard;
