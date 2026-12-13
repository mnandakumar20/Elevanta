import { useEffect, useState } from "react";
import { apiRequest } from "../api";
import { getStudentSession } from "../elevantaData";

function BackendJobsPanel() {
  const session = getStudentSession();
  const token = session.token;
  const [jobs, setJobs] = useState([]);
  const [appliedJobIds, setAppliedJobIds] = useState([]);
  const [notice, setNotice] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [applyingJobId, setApplyingJobId] = useState("");

  useEffect(() => {
    let active = true;

    async function loadJobs() {
      try {
        const [jobsResult, applicationsResult] = await Promise.all([
          apiRequest("/jobs?limit=100"),
          token ? apiRequest("/applications/me?limit=100", { token }) : Promise.resolve({ applications: [] }),
        ]);
        if (!active) return;
        setJobs(jobsResult.jobs || []);
        setAppliedJobIds(
          (applicationsResult.applications || [])
            .map((application) => application.job?._id)
            .filter(Boolean),
        );
        setNotice(null);
      } catch (error) {
        if (active) setNotice({ type: "error", text: error.message });
      } finally {
        if (active) setIsLoading(false);
      }
    }

    loadJobs();
    return () => {
      active = false;
    };
  }, [token]);

  const apply = async (job) => {
    if (!token) {
      setNotice({ type: "error", text: "Sign in with a backend student account to apply to backend jobs." });
      return;
    }

    setApplyingJobId(job._id);
    setNotice(null);
    try {
      await apiRequest(`/applications/jobs/${encodeURIComponent(job._id)}`, {
        method: "POST",
        token,
        body: {},
      });
      setAppliedJobIds((current) => [...new Set([...current, job._id])]);
      setNotice({ type: "success", text: `Application submitted for ${job.title}.` });
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    } finally {
      setApplyingJobId("");
    }
  };

  return (
    <section className="dashboard-panel backend-jobs-panel">
      <h2>Backend job listings</h2>
      <p className="backend-panel-note">
        Active opportunities loaded from the Elevanta API.
      </p>
      {notice && (
        <p className={notice.type === "success" ? "form-success" : "form-error"} role="status">
          {notice.text}
        </p>
      )}
      {isLoading ? (
        <p>Loading active jobs...</p>
      ) : jobs.length === 0 ? (
        <p>No active backend jobs are available right now.</p>
      ) : (
        jobs.map((job) => {
          const alreadyApplied = appliedJobIds.includes(job._id);
          const companyName = typeof job.company === "object"
            ? job.company?.name
            : "";
          return (
            <article className="backend-job-card" key={job._id}>
              <div>
                <h3>{job.title}</h3>
                <p>{companyName || "Company"} · {job.location}</p>
                <p>{job.jobType} · {job.workMode}</p>
                <p>{job.description}</p>
                {job.requiredSkills?.length > 0 && (
                  <p><strong>Skills:</strong> {job.requiredSkills.join(", ")}</p>
                )}
              </div>
              <button
                type="button"
                className="apply-btn"
                disabled={alreadyApplied || applyingJobId === job._id}
                onClick={() => apply(job)}
              >
                {alreadyApplied ? "Applied" : applyingJobId === job._id ? "Applying..." : "Apply to backend job"}
              </button>
            </article>
          );
        })
      )}
    </section>
  );
}

export default BackendJobsPanel;
