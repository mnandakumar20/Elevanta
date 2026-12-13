import { getSafeHttpUrl } from "../elevantaData";

function BackendInterviewsPanel({ interviews, error, isLoading }) {
  return (
    <section className="dashboard-panel backend-student-interviews">
      <h2>Live interviews</h2>
      <p className="backend-panel-note">
        Interview schedules loaded from your authenticated Elevanta account.
      </p>
      {error && <p className="form-error" role="alert">{error}</p>}
      {isLoading ? (
        <p>Loading your interviews...</p>
      ) : error ? null : (
        interviews.length === 0 ? (
          <p>No live interviews are scheduled for your account.</p>
        ) : (
          interviews.map((interview) => {
          const meetingLink = getSafeHttpUrl(interview.meetingLink);
          const isCancelled = interview.status === "cancelled";
          const job = interview.application?.job;

          return (
            <article className="backend-student-application" key={interview._id}>
              <div className="backend-student-application-heading">
                <div>
                  <h3>{job?.title || "Interview"}</h3>
                  <p>{interview.company?.name || job?.company?.name || "Company"}</p>
                </div>
                <span className="status">
                  {isCancelled ? "cancelled" : interview.status}
                </span>
              </div>
              <p className="backend-panel-note">
                {interview.round || "Interview"} · {new Date(interview.scheduledAt).toLocaleString()}
              </p>
              {!isCancelled && (
                <div className="student-interview-details">
                  <p><strong>Mode</strong><span>{interview.mode}</span></p>
                  {interview.mode === "offline" && interview.location && (
                    <p className="interview-venue"><strong>Venue</strong><span>{interview.location}</span></p>
                  )}
                  {interview.mode === "online" && meetingLink && (
                    <p className="interview-meeting-link">
                      <strong>Meeting URL</strong>
                      <a href={meetingLink} target="_blank" rel="noopener noreferrer">{meetingLink}</a>
                    </p>
                  )}
                  {interview.instructions && (
                    <p className="interview-instructions">
                      <strong>Additional instructions</strong><span>{interview.instructions}</span>
                    </p>
                  )}
                </div>
              )}
              {!isCancelled && interview.status === "scheduled" && interview.mode === "online" && meetingLink && (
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
            </article>
          );
          })
        )
      )}
    </section>
  );
}

export default BackendInterviewsPanel;
