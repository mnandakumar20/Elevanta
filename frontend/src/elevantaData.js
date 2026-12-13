export const SAMPLE_JOBS = [
  {
    id: "sample-infosys-junior",
    company: "Infosys",
    role: "Junior Software Developer",
    location: "Bangalore",
    type: "Full Time",
    category: "Software",
    skills: "JavaScript, React, SQL",
    description: "Build responsive application features with a guided engineering team.",
    source: "sample",
  },
  {
    id: "sample-microsoft-frontend",
    company: "Microsoft",
    role: "Frontend Developer",
    location: "Hyderabad",
    type: "Full Time",
    category: "Software",
    skills: "React, HTML, CSS",
    description: "Create accessible web experiences and reusable frontend components.",
    source: "sample",
  },
  {
    id: "sample-tcs-trainee",
    company: "TCS",
    role: "Graduate Trainee",
    location: "Pune",
    type: "Full Time",
    category: "Graduate",
    skills: "Java, SQL, Problem Solving",
    description: "Learn and contribute to enterprise delivery teams in a structured graduate program.",
    source: "sample",
  },
  {
    id: "sample-accenture-data",
    company: "Accenture",
    role: "Data Analyst Intern",
    location: "Chennai",
    type: "Internship",
    category: "Data",
    skills: "Excel, SQL, Python",
    description: "Assist teams with data preparation, reporting, and basic analysis.",
    source: "sample",
  },
];

export function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

export function getStudentSession() {
  return readStorage("elevantaSession", {});
}

export function getCompanySession() {
  return readStorage("elevantaCompanySession", {});
}

function getStudentStorageKey(session) {
  return session?.studentId || normalizeEmail(session?.email);
}

export function getStudentProfile(session = getStudentSession()) {
  const profiles = readStorage("elevantaStudentProfiles", {});
  const byId = session?.studentId ? profiles[session.studentId] : null;
  const sessionEmail = normalizeEmail(session?.email);
  const byEmail = sessionEmail ? profiles[sessionEmail] : null;
  if (byId) return byId;
  if (byEmail) return byEmail;

  const legacy = readStorage("elevantaStudentProfile", {});
  const accounts = readStorage("elevantaStudentAccounts", []);
  const legacyEmail = normalizeEmail(legacy?.email);
  const hasLegacyData = legacy && Object.keys(legacy).length > 0;
  if (
    hasLegacyData &&
    ((!session?.studentId && !sessionEmail) ||
      (legacyEmail && legacyEmail === sessionEmail) ||
      (!legacyEmail && accounts.length <= 1))
  ) {
    return legacy;
  }

  const matchedAccount = accounts.find(
    (item) =>
      (session?.studentId && item.id === session.studentId) ||
      (sessionEmail && normalizeEmail(item.email) === sessionEmail),
  );
  if (matchedAccount) {
    return {
      fullName: matchedAccount.name || "",
      email: matchedAccount.email || "",
      phone: matchedAccount.phone || "",
    };
  }
  if (sessionEmail || session?.name) {
    return {
      fullName: session?.name || "",
      email: session?.email || "",
    };
  }
  return {};
}

export function saveStudentProfile(profile, session = getStudentSession()) {
  const key = getStudentStorageKey(session) || normalizeEmail(profile?.email);
  if (!key) {
    writeStorage("elevantaStudentProfile", profile);
    return;
  }
  const profiles = readStorage("elevantaStudentProfiles", {});
  profiles[key] = {
    ...profile,
    studentId: session?.studentId || profile?.studentId || "",
  };
  writeStorage("elevantaStudentProfiles", profiles);
}

export function getStudentAtsScore(session = getStudentSession()) {
  const scores = readStorage("elevantaAtsScores", {});
  const byId = session?.studentId ? scores[session.studentId] : null;
  const sessionEmail = normalizeEmail(session?.email);
  const byEmail = sessionEmail ? scores[sessionEmail] : null;
  if (byId) return byId;
  if (byEmail) return byEmail;

  const legacy = readStorage("elevantaAtsScore", null);
  const accounts = readStorage("elevantaStudentAccounts", []);
  const legacyEmail = normalizeEmail(legacy?.studentEmail);
  if (
    legacy &&
    ((!session?.studentId && !sessionEmail) ||
      (legacyEmail && legacyEmail === sessionEmail) ||
      (!legacyEmail && accounts.length <= 1))
  ) {
    return legacy;
  }
  return null;
}

export function saveStudentAtsScore(atsData, session = getStudentSession()) {
  const key = getStudentStorageKey(session);
  const payload = {
    ...atsData,
    studentId: session?.studentId || "",
    studentEmail: session?.email || "",
  };
  if (!key) {
    writeStorage("elevantaAtsScore", payload);
    return;
  }
  const scores = readStorage("elevantaAtsScores", {});
  scores[key] = payload;
  writeStorage("elevantaAtsScores", scores);
}

export function getApplications() {
  return readStorage("elevantaApplications", []);
}

export function getCompanyJobs() {
  return readStorage("elevantaCompanyJobs", []);
}

export function getAllJobs() {
  return [...SAMPLE_JOBS, ...getCompanyJobs()];
}

export function isJobOwnedByCompany(job, companySession = getCompanySession()) {
  if (job?.companyId && companySession?.companyId) {
    return job.companyId === companySession.companyId;
  }
  const jobEmail = normalizeEmail(job?.companyEmail);
  const sessionEmail = normalizeEmail(companySession?.email);
  if (jobEmail && sessionEmail) {
    return jobEmail === sessionEmail;
  }
  return false;
}

export function isApplicationForStudent(application, sessionOrEmail) {
  const studentId = typeof sessionOrEmail === "object" ? sessionOrEmail?.studentId : "";
  const rawEmail = typeof sessionOrEmail === "object" ? sessionOrEmail?.email : sessionOrEmail;
  const studentEmail = normalizeEmail(rawEmail);

  if (application?.studentId && studentId) {
    return application.studentId === studentId;
  }
  const appEmail = normalizeEmail(application?.studentEmail);
  if (appEmail && studentEmail) {
    return appEmail === studentEmail;
  }
  return !studentId && !studentEmail;
}

export function isSameApplication(first, second) {
  if (first?.id && second?.id) {
    return first.id === second.id;
  }
  return (
    first?.jobId === second?.jobId &&
    normalizeEmail(first?.studentEmail) === normalizeEmail(second?.studentEmail) &&
    (first?.appliedAt || "") === (second?.appliedAt || "")
  );
}

export function getSafeHttpUrl(value) {
  if (typeof value !== "string" || !value.trim()) return null;

  try {
    const url = new URL(value.trim());
    if (!["http:", "https:"].includes(url.protocol) || !url.hostname || url.username || url.password) {
      return null;
    }
    return url.href;
  } catch {
    return null;
  }
}

export function isValidInterviewDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || "");
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function isValidInterviewTime(value) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value || "");
}

export function getApplicationKey(application, fallbackIndex = 0) {
  return application.id || `${application.jobId}-${fallbackIndex}`;
}

export function createRecordId(prefix) {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

