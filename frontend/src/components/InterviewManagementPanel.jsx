import { useEffect, useState } from "react";
import { apiRequest } from "../api";
import { getCompanySession, getSafeHttpUrl } from "../elevantaData";

const EMPTY_FORM = {
  date: "",
  time: "",
  mode: "online",
  meetingLink: "",
  location: "",
  round: "Interview",
  instructions: "",
};

const APPLICATION_STATUSES = [
  { value: "applied", label: "Application Submitted" },
  { value: "reviewing", label: "Under Review" },
  { value: "shortlisted", label: "Shortlisted" },
  { value: "interview", label: "Interview" },
  { value: "selected", label: "Selected" },
  { value: "rejected", label: "Rejected" },
];

function getApplicationStatusLabel(status) {
  return APPLICATION_STATUSES.find((item) => item.value === status)?.label || status;
}

function toLocalDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { date: "", time: "" };
  const pad = (part) => String(part).padStart(2, "0");
  return {
    date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  };
}

function findInterviewsForApplication(interviews, applicationId) {
  return interviews.filter(
    (interview) =>
      interview.application?._id === applicationId ||
      interview.application === applicationId,
  );
}

function getLocalDateInputValue(date = new Date()) {
  const pad = (part) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function findActiveInterview(interviews, applicationId) {
  return interviews.find(
    (interview) =>
      interview.status === "scheduled" &&
      (interview.application?._id === applicationId ||
        interview.application === applicationId),
  );
}

function InterviewManagementPanel({ refreshSignal = 0, onApplicationsChange }) {
  const session = getCompanySession();
  const token = session.token;
  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState("");
  const [applications, setApplications] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [editingInterview, setEditingInterview] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [notice, setNotice] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingApplicants, setIsLoadingApplicants] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const minDate = getLocalDateInputValue();

  useEffect(() => {
    let active = true;

    async function loadCompanyData() {
      if (!token) {
        setNotice({
          type: "error",
          text: "Sign in with a backend company account to manage live interviews.",
        });
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      try {
        const [jobsResult, interviewsResult] = await Promise.all([
          apiRequest("/jobs/company/my-jobs?limit=100", { token }),
          apiRequest("/interviews/company?limit=100", { token }),
        ]);
        if (!active) return;
        const companyJobs = jobsResult.jobs || [];
        setJobs(companyJobs);
        setInterviews(interviewsResult.interviews || []);
        setSelectedJobId((current) => current || companyJobs[0]?._id || "");
        setNotice(null);
      } catch (error) {
        if (active) setNotice({ type: "error", text: error.message });
      } finally {
        if (active) setIsLoading(false);
      }
    }

    loadCompanyData();
    return () => {
      active = false;
    };
  }, [token, refreshKey, refreshSignal]);

  useEffect(() => {
    let active = true;

    async function loadApplicants() {
      if (!token || !selectedJobId) {
        setApplications([]);
        return;
      }

      setIsLoadingApplicants(true);
      try {
        const result = await apiRequest(
          `/applications/jobs/${encodeURIComponent(selectedJobId)}/applicants?limit=100`,
          { token },
        );
        if (active) setApplications(result.applications || []);
      } catch (error) {
        if (active) {
          setApplications([]);
          setNotice({ type: "error", text: error.message });
        }
      } finally {
        if (active) setIsLoadingApplicants(false);
      }
    }

    loadApplicants();
    return () => {
      active = false;
    };
  }, [token, selectedJobId, refreshKey]);

  const openNewSchedule = (application) => {
    if (findActiveInterview(interviews, application._id)) {
      setNotice({
        type: "error",
        text: "An active interview already exists for this application. Update or cancel it before scheduling another.",
      });
      return;
    }
    setSelectedApplication(application);
    setEditingInterview(null);
    setForm(EMPTY_FORM);
    setNotice(null);
  };

  const openEditSchedule = (application, interview) => {
    const localDateTime = toLocalDateTime(interview.scheduledAt);
    setSelectedApplication(application);
    setEditingInterview(interview);
    setForm({
      ...EMPTY_FORM,
      ...localDateTime,
      mode: interview.mode,
      meetingLink: interview.meetingLink || "",
      location: interview.location || "",
      round: interview.round || "Interview",
      instructions: interview.instructions || "",
    });
    setNotice(null);
  };

  const closeForm = () => {
    setSelectedApplication(null);
    setEditingInterview(null);
    setForm(EMPTY_FORM);
  };

  const saveInterview = async (event) => {
    event.preventDefault();
    setNotice(null);

    if (!selectedApplication?._id) {
      setNotice({ type: "error", text: "The application record is missing its ID." });
      return;
    }
    if (
      !editingInterview &&
      findActiveInterview(interviews, selectedApplication._id)
    ) {
      setNotice({
        type: "error",
        text: "An active interview already exists for this application.",
      });
      return;
    }
    if (!form.date || !form.time || !form.round.trim()) {
      setNotice({ type: "error", text: "Enter the interview date, time, and round." });
      return;
    }
    const scheduledAt = new Date(`${form.date}T${form.time}`);
    if (Number.isNaN(scheduledAt.getTime()) || scheduledAt <= new Date()) {
      setNotice({ type: "error", text: "Choose a valid future interview date and time." });
      return;
    }

    let meetingLink = "";
    let location = "";
    if (form.mode === "online") {
      meetingLink = getSafeHttpUrl(form.meetingLink);
      if (!meetingLink) {
        setNotice({ type: "error", text: "Enter a valid HTTP or HTTPS meeting link." });
        return;
      }
    } else if (form.mode === "offline") {
      location = form.location.trim();
      if (!location) {
        setNotice({ type: "error", text: "Enter the interview venue or address." });
        return;
      }
    } else {
      setNotice({ type: "error", text: "Select online or offline interview mode." });
      return;
    }

    const body = {
      scheduledAt: scheduledAt.toISOString(),
      mode: form.mode,
      meetingLink,
      location,
      round: form.round.trim(),
      instructions: form.instructions.trim(),
    };

    setIsSaving(true);
    try {
      let result;
      if (editingInterview) {
        result = await apiRequest(`/interviews/${encodeURIComponent(editingInterview._id)}`, {
          method: "PATCH",
          token,
          body,
        });
      } else {
        result = await apiRequest(
          `/interviews?applicationId=${encodeURIComponent(selectedApplication._id)}`,
          { method: "POST", token, body },
        );
      }
      if (!result.success || !result.interview) {
        throw new Error(result.message || "The interview was not saved.");
      }

      setInterviews((current) => {
        const existingIndex = current.findIndex(
          (interview) => interview._id === result.interview._id,
        );
        if (existingIndex < 0) return [...current, result.interview];
        return current.map((interview) =>
          interview._id === result.interview._id ? result.interview : interview,
        );
      });
      setApplications((current) =>
        current.map((application) =>
          application._id === selectedApplication._id
            ? { ...application, status: "interview" }
            : application,
        ),
      );
      if (!editingInterview) onApplicationsChange?.();
      setNotice({
        type: "success",
        text: editingInterview ? "Interview updated." : "Interview scheduled.",
      });
      closeForm();
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    } finally {
      setIsSaving(false);
    }
  };

  const updateApplicationStatus = async (application, status) => {
    if (status === "interview") {
      openNewSchedule(application);
      return;
    }

    setNotice(null);
    try {
      await apiRequest(`/applications/${encodeURIComponent(application._id)}/status`, {
        method: "PATCH",
        token,
        body: { status },
      });
      setRefreshKey((key) => key + 1);
      onApplicationsChange?.();
      setNotice({ type: "success", text: "Application status updated." });
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    }
  };

  const cancelInterview = async (interview) => {
    if (!window.confirm("Cancel this interview? The interview record will be kept.")) return;
    setNotice(null);
    try {
      const result = await apiRequest(
        `/interviews/${encodeURIComponent(interview._id)}/cancel`,
        { method: "PATCH", token },
      );
      if (!result.success || !result.interview) {
        throw new Error(result.message || "The interview was not cancelled.");
      }
      setInterviews((current) =>
        current.map((item) =>
          item._id === result.interview._id ? result.interview : item,
        ),
      );
      setNotice({ type: "success", text: "Interview cancelled." });
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    }
  };

  return (
    <section id="backend-interviews" className="dashboard-panel backend-interview-panel">
      <h2>Live applicants &amp; interview management</h2>
      <p className="backend-panel-note">
        Connected to the Elevanta backend. These records are separate from the local demo listings below.
      </p>
      {notice && (
        <p className={notice.type === "success" ? "form-success" : "form-error"} role="status">
          {notice.text}
        </p>
      )}

      {isLoading ? (
        <p>Loading company jobs and interviews...</p>
      ) : !token ? (
        <p>Backend company sign-in is required to manage interviews.</p>
      ) : jobs.length === 0 ? (
        <section className="live-applications-list live-applications-empty">
          <h3>Live Applications</h3>
          <p>No live backend jobs yet. Publish a live job to make it available to students.</p>
          <a className="text-action" href="#post-job">Go to Post a Job</a>
        </section>
      ) : (
        <>
          <div className="backend-company-jobs">
            <h3>Your live backend jobs</h3>
            <div className="backend-company-job-list">
              {jobs.map((job) => (
                <article className="backend-company-job" key={job._id}>
                  <div>
                    <strong>{job.title}</strong>
                    <p>{job.location} · {job.jobType} · {job.workMode}</p>
                  </div>
                  <span className="status">{job.status}</span>
                </article>
              ))}
            </div>
          </div>
          <label className="backend-job-select-label" htmlFor="backend-interview-job">
            Select one of your backend jobs
          </label>
          <select
            id="backend-interview-job"
            className="backend-job-select"
            value={selectedJobId}
            onChange={(event) => {
              closeForm();
              setSelectedJobId(event.target.value);
            }}
          >
            {jobs.map((job) => (
              <option key={job._id} value={job._id}>
                {job.title} · {job.location}
              </option>
            ))}
          </select>

          {isLoadingApplicants ? (
            <p>Loading applicants...</p>
          ) : applications.length === 0 ? (
            <section className="live-applications-list">
              <h3>Live Applications</h3>
              <p>No live applications have been submitted for this job yet.</p>
            </section>
          ) : (
            <section className="live-applications-list">
              <h3>Live Applications</h3>
              {applications.map((application) => {
              const applicationInterviews = findInterviewsForApplication(
                interviews,
                application._id,
              );
              const activeInterview = findActiveInterview(interviews, application._id);

              return (
                <article className="backend-applicant-card" key={application._id}>
                  <div className="backend-applicant-heading">
                    <div>
                      <strong>{application.student?.name || "Student"}</strong>
                      {application.student?.email && <p>{application.student.email}</p>}
                      <p className="live-application-job-title">
                        Job: {jobs.find((job) => job._id === selectedJobId)?.title || "Job details unavailable"}
                      </p>
                      <span className="status">{getApplicationStatusLabel(application.status)}</span>
                    </div>
                    <div className="backend-applicant-actions">
                      <label className="visually-hidden" htmlFor={`application-status-${application._id}`}>
                        Application status
                      </label>
                      <select
                        id={`application-status-${application._id}`}
                        value={application.status}
                        onChange={(event) => updateApplicationStatus(application, event.target.value)}
                      >
                        {APPLICATION_STATUSES.map(({ value, label }) => (
                          <option key={value} value={value} disabled={value === "applied"}>
                            {label}
                          </option>
                        ))}
                      </select>
                      {application.status === "interview" && !activeInterview && (
                        <button
                          type="button"
                          className="view-btn"
                          onClick={() => openNewSchedule(application)}
                        >
                          Schedule Interview
                        </button>
                      )}
                    </div>
                  </div>

                  {applicationInterviews.map((interview) => (
                    <div className="backend-interview-row" key={interview._id}>
                      <div>
                        <strong>{interview.round}</strong>
                        <p>
                          {new Date(interview.scheduledAt).toLocaleString()} · {interview.mode} · {interview.status}
                        </p>
                        {interview.mode === "offline" && interview.location && <p>{interview.location}</p>}
                        {interview.mode === "online" && interview.meetingLink && <p>{interview.meetingLink}</p>}
                        {interview.instructions && <p><strong>Instructions:</strong> {interview.instructions}</p>}
                      </div>
                      <div className="job-actions">
                        {interview.status !== "cancelled" && (
                          <>
                            <button
                              type="button"
                              className="view-btn"
                              onClick={() => openEditSchedule(application, interview)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="danger-btn"
                              onClick={() => cancelInterview(interview)}
                            >
                              Cancel
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}

                </article>
              );
              })}
            </section>
          )}
        </>
      )}
      {selectedApplication && (
        <div className="interview-modal-backdrop">
          <section
            className="interview-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="interview-modal-title"
          >
            <div className="interview-modal-heading">
              <div>
                <p className="backend-panel-note">
                  {selectedApplication.student?.name || "Student"}
                </p>
                <h3 id="interview-modal-title">
                  {editingInterview ? "Edit interview" : "Schedule interview"}
                </h3>
              </div>
            </div>
            <form className="interview-schedule-form" onSubmit={saveInterview} noValidate>
              <div className="interview-form-grid">
                <div>
                  <label htmlFor="interview-date">Date</label>
                  <input
                    id="interview-date"
                    type="date"
                    min={minDate}
                    value={form.date}
                    onChange={(event) => setForm({ ...form, date: event.target.value })}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="interview-time">Time</label>
                  <input
                    id="interview-time"
                    type="time"
                    value={form.time}
                    onChange={(event) => setForm({ ...form, time: event.target.value })}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="interview-mode">Interview type</label>
                  <select
                    id="interview-mode"
                    value={form.mode}
                    onChange={(event) => setForm({
                      ...form,
                      mode: event.target.value,
                      meetingLink: "",
                      location: "",
                    })}
                  >
                    <option value="online">Online</option>
                    <option value="offline">Offline</option>
                  </select>
                </div>
                {form.mode === "online" ? (
                  <div>
                    <label htmlFor="interview-link">Meeting URL</label>
                    <input
                      id="interview-link"
                      type="url"
                      value={form.meetingLink}
                      onChange={(event) => setForm({ ...form, meetingLink: event.target.value })}
                      placeholder="https://meeting.example.com"
                      required
                    />
                  </div>
                ) : (
                  <div>
                    <label htmlFor="interview-location">Location</label>
                    <input
                      id="interview-location"
                      value={form.location}
                      onChange={(event) => setForm({ ...form, location: event.target.value })}
                      placeholder="Office address or venue"
                      required
                    />
                  </div>
                )}
              </div>
              <div>
                <label htmlFor="interview-instructions">Additional instructions (optional)</label>
                <textarea
                  id="interview-instructions"
                  rows="3"
                  maxLength={2000}
                  value={form.instructions}
                  onChange={(event) => setForm({ ...form, instructions: event.target.value })}
                  placeholder="Share anything the student should prepare."
                />
              </div>
              {notice?.type === "error" && (
                <p className="form-error" role="alert">{notice.text}</p>
              )}
              <div className="interview-modal-actions">
                <button type="button" className="view-btn" onClick={closeForm} disabled={isSaving}>
                  Cancel
                </button>
                <button type="submit" className="apply-btn" disabled={isSaving}>
                  {isSaving ? "Scheduling..." : editingInterview ? "Save changes" : "Schedule Interview"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}

export default InterviewManagementPanel;
