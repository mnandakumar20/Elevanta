import { useEffect, useState } from "react";
import { apiRequest } from "../api";
import { getSafeHttpUrl, getStudentSession } from "../elevantaData";

function BackendApplicationsPanel() {
  const session = getStudentSession();
  const token = session.token;
  const [applications, setApplications] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadBackendRecords() {
      if (!token) {
        setError("Sign in with a backend student account to see live applications and interviews.");
        setIsLoading(false);
        return;
      }

      try {
        const [applicationsResult, interviewsResult] = await Promise.all([
          apiRequest("/applications/me?limit=100", { token }),
          apiRequest("/interviews/me?limit=100", { token }),
        ]);
        if (!active) return;
        setApplications(applicationsResult.applications || []);
        setInterviews(interviewsResult.interviews || []);
        setError("");
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setIsLoading(false);
      }
    }

    loadBackendRecords();
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <section className="dashboard-panel backend-applications-panel">
      <h2>Live applications &amp; interviews</h2>
      <p className="backend-panel-note">
        These records come from your authenticated Elevanta account. Local demo applications remain listed separately below.
      </p>
      {error && <p className="form-error" role="status">{error}</p>}
      {isLoading ? (
        <p>Loading your applications and interviews...</p>
      ) : !token ? (
        <p>Backend student sign-in is required to load these records.</p>
      ) : applications.length === 0 ? (
        <p>No backend applications yet. Apply to a live backend job to see it here.</p>
      ) : (
        applications.map((application) => {
          const job = application.job;
          const applicationInterviews = interviews.filter(
            (interview) =>
              interview.application?._id === application._id ||
              interview.application === application._id,
          );
          const companyName =
            job?.company?.name ||
            applicationInterviews[0]?.company?.name ||
            "Company";

          return (
            <article className="backend-student-application" key={application._id}>
              <div className="backend-student-application-heading">
                <div>
                  <h3>{job?.title || "Job details unavailable"}</h3>
                  <p>{companyName}{job?.location ? ` · ${job.location}` : ""}</p>
                </div>
                <span className="status">{application.status}</span>
              </div>
              {application.appliedAt && (
                <p className="backend-panel-note">
                  Applied {new Date(application.appliedAt).toLocaleDateString()}
                </p>
              )}

              {application.status === "interview" && applicationInterviews.length === 0 && (
                <p className="interview-pending">Interview details pending</p>
              )}
              {applicationInterviews.map((interview) => {
                const meetingLink = getSafeHttpUrl(interview.meetingLink);
                const isCancelled = interview.status === "cancelled";

                return (
                  <div className="backend-student-interview" key={interview._id}>
                    <div className="student-interview-heading">
                      <div>
                        <span className="interview-indicator">
                          {isCancelled ? "Interview cancelled" : interview.status === "completed" ? "Interview completed" : "Interview scheduled"}
                        </span>
                        <h4>{interview.round || "Interview"}</h4>
                        <p>{interview.company?.name || companyName}</p>
                      </div>
                    </div>
                    {!isCancelled && (
                      <div className="student-interview-details">
                        <p><strong>Date and time</strong><span>{new Date(interview.scheduledAt).toLocaleString()}</span></p>
                        <p><strong>Mode</strong><span>{interview.mode}</span></p>
                        {interview.mode === "offline" && interview.location && (
                          <p className="interview-venue"><strong>Venue</strong><span>{interview.location}</span></p>
                        )}
                      </div>
                    )}
                    {!isCancelled && interview.mode === "online" && meetingLink && interview.status === "scheduled" && (
                      <a
                        className="apply-btn join-interview-btn"
                        href={meetingLink}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Join Interview
                      </a>
                    )}
                    {!isCancelled && interview.mode === "online" && !meetingLink && (
                      <p className="interview-pending-copy">The meeting link is unavailable. Contact the company.</p>
                    )}
                  </div>
                );
              })}
            </article>
          );
        })
      )}
    </section>
  );
}

export default BackendApplicationsPanel;
