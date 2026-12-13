import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import "../Dashboard.css";
import LogoutConfirmation from "../components/LogoutConfirmation";
import { getStudentSession, saveStudentAtsScore } from "../elevantaData";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

const EMAIL_REGEX =
  /[A-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?\.)+[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?/i;
const VALID_EMAIL_REGEX = new RegExp(`^${EMAIL_REGEX.source}$`, "i");

function getMailtoEmail(url) {
  if (typeof url !== "string" || !/^mailto:/i.test(url)) return [];

  const recipients = url.slice(url.indexOf(":") + 1).split(/[?#]/, 1)[0].split(",");
  const emails = new Set();
  for (const recipient of recipients) {
    let email;
    try {
      email = decodeURIComponent(recipient.trim());
    } catch {
      continue;
    }
    if (VALID_EMAIL_REGEX.test(email)) emails.add(email);
  }
  return [...emails];
}

// 1. Extract text from PDF
async function extractPDFText(file) {
  const arrayBuffer = await file.arrayBuffer();

  const pdf = await pdfjsLib.getDocument({
    data: arrayBuffer,
  }).promise;

  let fullText = "";
  const hyperlinkEmails = new Set();

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const textContent = await page.getTextContent();
    const annotations = await page.getAnnotations();

    const pageText = textContent.items.map((item) => item.str).join(" ");

    fullText += pageText + "\n";
    for (const annotation of annotations) {
      const url = annotation.url || annotation.unsafeUrl;
      for (const email of getMailtoEmail(url)) {
        hyperlinkEmails.add(email);
      }
    }
  }

  return { text: fullText, hyperlinkEmails: [...hyperlinkEmails] };
}

// 2. Calculate basic ATS score
function calculateATSScore(text, hyperlinkEmails = []) {
  const checks = [
    { name: "Email", regex: EMAIL_REGEX },
    { name: "Phone", regex: /\b\d{10}\b/ },
    { name: "Education", regex: /education|degree|college|university/i },
    { name: "Skills", regex: /skills|technologies|technical skills/i },
    { name: "Projects", regex: /projects|project experience/i },
    { name: "Experience", regex: /experience|internship|employment/i },
    { name: "Certifications", regex: /certifications|certificates/i },
  ];

  const emailText = [text, ...new Set(hyperlinkEmails)].join("\n");
  const matched = checks.filter((item) =>
    item.name === "Email" ? item.regex.test(emailText) : item.regex.test(text),
  );
  const missing = checks.filter((item) =>
    item.name === "Email" ? !item.regex.test(emailText) : !item.regex.test(text),
  );

  const score = Math.round((matched.length / checks.length) * 100);

  return {
    score,
    matched: matched.map((item) => item.name),
    missing: missing.map((item) => item.name),
  };
}

// 3. Generate recommendations based on missing sections
function generateRecommendations(missingSections) {
  const suggestions = {
    Email: "Add a professional email address to your resume.",
    Phone: "Include a valid contact number.",
    Education: "Add your degree, college, and graduation details.",
    Skills:
      "Include a skills section listing relevant technical and soft skills.",
    Projects: "Add projects with technologies used and your contributions.",
    Experience:
      "Include relevant internships, work, or practical experience if applicable.",
    Certifications: "Add relevant certifications you have completed, if any.",
  };

  return missingSections.map((section) => suggestions[section]);
}

function calculateKeywordMatch(resumeText, jobDescription) {
  const stopWords = new Set(["and", "the", "with", "for", "from", "have", "your", "will", "this", "that", "are", "our", "you", "a", "to", "of", "in", "on"]);
  const keywords = [...new Set(
    jobDescription.toLowerCase().match(/[a-z][a-z+#.-]{2,}/g)?.filter((word) => !stopWords.has(word)) || [],
  )].filter((word) => word.length >= 3);
  const resume = resumeText.toLowerCase();
  const matched = keywords.filter((word) => resume.includes(word));
  const missing = keywords.filter((word) => !resume.includes(word)).slice(0, 12);
  const score = keywords.length ? Math.round((matched.length / keywords.length) * 100) : null;
  return { matched: matched.slice(0, 20), missing, score };
}

// 4. ATS Resume Tracker Component
function ATSResumeTracker() {
  const fileInputRef = useRef(null);
  const [resume, setResume] = useState(null);
  const [extractedText, setExtractedText] = useState("");
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [jobDescription, setJobDescription] = useState("");
  const [keywordMatch, setKeywordMatch] = useState(null);
  const [error, setError] = useState("");

  // Handle resume selection
  const handleFile = (file) => {
    if (!file) return;
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (isPdf) {
      setResume(file);
      setExtractedText("");
      setAnalysis(null);
      setKeywordMatch(null);
      setError("");
    } else {
      setError("Please select a PDF file.");
    }
  };

  // Analyze uploaded resume
  const handleAnalyze = async () => {
    if (!resume) return;

    try {
      setLoading(true);
      setError("");

      const { text, hyperlinkEmails } = await extractPDFText(resume);
      setExtractedText(text);

      const result = calculateATSScore(text, hyperlinkEmails);
      const keywords = jobDescription.trim() ? calculateKeywordMatch(text, jobDescription) : null;
      setAnalysis(result);
      setKeywordMatch(keywords);
      saveStudentAtsScore({
        score: result.score,
        jobMatchScore: keywords?.score ?? null,
        fileName: resume.name,
        analyzedAt: new Date().toISOString(),
      }, getStudentSession());
    } catch (error) {
      console.error("PDF extraction error:", error);
      setError(`PDF could not be read: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Generate suggestions from the analysis
  const recommendations = analysis
    ? generateRecommendations(analysis.missing)
    : [];

  return (
    <div className="dashboard">
      {/* Sidebar */}
      <aside className="sidebar">
        <h2>Elevanta</h2>

        <nav>
          <Link to="/student-dashboard">Dashboard</Link>
          <Link to="/student-profile">My Profile</Link>
          <Link to="/find-jobs">Find Jobs</Link>
          <Link to="/my-applications">My Applications</Link>
          <Link to="/ats-tracker" className="active">ATS Resume Tracker</Link>
        </nav>

        <LogoutConfirmation sessionKey="elevantaSession" />
      </aside>

      {/* Main Content */}
      <main className="dashboard-main">
        <header className="dashboard-header">
          <h1>ATS Resume Tracker</h1>
          <p>Upload your resume and prepare for your next opportunity.</p>
        </header>

        {/* Upload Panel */}
        <div className="dashboard-panel ats-upload">
          <div className="ats-icon">📄</div>

          <h2>Upload Your Resume</h2>
          <p>Choose a PDF resume from your device.</p>

          {/* Upload Area */}
          <label htmlFor="resume-upload" className="upload-area">
            <span className="upload-symbol">⬆</span>
            <strong>Click to browse your files</strong>
            <span>PDF files only</span>
          </label>

          <input
            ref={fileInputRef}
            id="resume-upload"
            type="file"
            accept=".pdf,application/pdf"
            hidden
            onChange={(e) => {
              const selectedFile = e.target.files?.[0];
              if (selectedFile) {
                handleFile(selectedFile);
              }
              e.target.value = "";
            }}
          />

          {/* Selected Resume */}
          {resume && (
            <div className="selected-resume">
              <span>📄</span>

              <div>
                <strong>{resume.name}</strong>
                <p>{(resume.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setResume(null);
                  setExtractedText("");
                  setAnalysis(null);
                  setKeywordMatch(null);
                  setError("");
                  if (fileInputRef.current) {
                    fileInputRef.current.value = "";
                  }
                }}
              >
                Remove
              </button>
            </div>
          )}

          <div className="job-description-input">
            <label htmlFor="job-description"><strong>Optional: Job description</strong></label>
            <textarea
              id="job-description"
              rows="5"
              value={jobDescription}
              onChange={(event) => setJobDescription(event.target.value)}
              placeholder="Paste a job description to estimate resume keyword coverage."
            />
            <p>Uses simple word matching, not AI or a real ATS. It is only a study aid.</p>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}

          {/* Analyze Button */}
          <button
            type="button"
            className="apply-btn analyze-btn"
            disabled={!resume || loading}
            onClick={handleAnalyze}
          >
            {loading ? "Analyzing Resume..." : "Analyze Resume"}
          </button>

          <p className="ats-note">
            Upload your resume to check for important sections and keywords.
          </p>

          {/* ATS Analysis Results */}
          {analysis && (
            <div className="ats-results">
              <h2>ATS Analysis Results</h2>

              <div className="ats-score">
                <h1>{analysis.score}%</h1>
                <p>Resume Match Score</p>
              </div>

              <div className="ats-sections">
                <div>
                  <h3>Sections Found</h3>
                  {analysis.matched.length > 0 ? (
                    analysis.matched.map((item, index) => (
                      <p key={index}>✅ {item}</p>
                    ))
                  ) : (
                    <p>No sections detected.</p>
                  )}
                </div>

                <div>
                  <h3>Sections Missing</h3>
                  {analysis.missing.length === 0 ? (
                    <p>🎉 All sections detected!</p>
                  ) : (
                    analysis.missing.map((item, index) => (
                      <p key={index}>⚠️ {item}</p>
                    ))
                  )}
                </div>
              </div>

              {keywordMatch && (
                <div className="keyword-match">
                  <h3>Job Description Keyword Match</h3>
                  <div className="ats-score"><h1>{keywordMatch.score}%</h1><p>Estimated keyword coverage</p></div>
                  <div className="ats-sections">
                    <div><h3>Matching Keywords</h3>{keywordMatch.matched.length ? keywordMatch.matched.map((word) => <span className="keyword-chip matched" key={word}>{word}</span>) : <p>No clear matches found.</p>}</div>
                    <div><h3>Missing Keywords</h3>{keywordMatch.missing.length ? keywordMatch.missing.map((word) => <span className="keyword-chip missing" key={word}>{word}</span>) : <p>No major keywords missing.</p>}</div>
                  </div>
                  <p className="ats-limit">This is a basic text comparison, not an AI-powered or employer-approved ATS score.</p>
                </div>
              )}

              {/* Recommendations */}
              <div className="ats-recommendations">
                <h3>💡 Recommendations</h3>

                {recommendations.length === 0 ? (
                  <p>Your resume contains all the sections checked.</p>
                ) : (
                  recommendations.map((suggestion, index) => (
                    <p key={index}>
                      {index + 1}. {suggestion}
                    </p>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Extracted Text Preview */}
          {extractedText && (
            <div className="extracted-text">
              <h3>Extracted Resume Text</h3>
              <pre>{extractedText}</pre>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default ATSResumeTracker;
