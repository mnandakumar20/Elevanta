import { useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api";
import LogoutConfirmation from "../components/LogoutConfirmation";
import { getStudentSession } from "../elevantaData";
import "../Dashboard.css";
import "./AIInterviewPrep.css";

const CATEGORY_OPTIONS = [
  { value: "technical", label: "Technical Fundamentals" },
  { value: "frequent", label: "Frequently Asked Technical" },
  { value: "coding", label: "Coding and Problem-Solving" },
  { value: "scenario", label: "Scenario-Based" },
  { value: "hr", label: "HR / Behavioral" },
];

const INITIAL_FORM = {
  jobTitle: "",
  jobDescription: "",
  experienceLevel: "fresher",
  questionCount: 15,
  categories: ["technical", "frequent", "coding", "scenario", "hr"],
};

function getQuestionText(question) {
  return [
    `Question ${question.number}: ${question.question}`,
    question.scenario ? `Scenario: ${question.scenario}` : "",
    question.problemStatement ? `Problem: ${question.problemStatement}` : "",
    question.expectedInput ? `Expected input: ${question.expectedInput}` : "",
    question.expectedOutput ? `Expected output: ${question.expectedOutput}` : "",
    question.solution ? "" : `Suggested answer: ${question.answer}`,
    question.explanation ? `Why this works: ${question.explanation}` : "",
    question.logic ? `Solution logic: ${question.logic}` : "",
    question.solution ? `Suggested solution:\n${question.solution}` : "",
    question.timeComplexity ? `Time complexity: ${question.timeComplexity}` : "",
    question.spaceComplexity ? `Space complexity: ${question.spaceComplexity}` : "",
    question.example ? `Example: ${question.example}` : "",
    question.reasoning ? `Reasoning: ${question.reasoning}` : "",
    question.tips ? `Personalization tip: ${question.tips}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

function AIInterviewPrep() {
  const session = getStudentSession();
  const [form, setForm] = useState(INITIAL_FORM);
  const [results, setResults] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [copyMessage, setCopyMessage] = useState("");
  const [expandedQuestions, setExpandedQuestions] = useState(new Set());

  const updateForm = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: name === "questionCount" ? Number(value) : value,
    }));
  };

  const toggleCategory = (category) => {
    setForm((current) => ({
      ...current,
      categories: current.categories.includes(category)
        ? current.categories.filter((item) => item !== category)
        : [...current.categories, category],
    }));
  };

  const generateQuestions = async (event) => {
    event?.preventDefault();
    setError("");
    setCopyMessage("");

    if (!form.jobTitle.trim() && !form.jobDescription.trim()) {
      setError("Enter a job title or job description to personalize your questions.");
      return;
    }
    if (!form.categories.length) {
      setError("Choose at least one question category.");
      return;
    }
    if (!session.token) {
      setError("Your student session has expired. Please sign in again.");
      return;
    }

    setIsLoading(true);
    try {
      const response = await apiRequest("/interview-prep/generate", {
        method: "POST",
        token: session.token,
        body: form,
      });
      if (!response.success || !Array.isArray(response.categories)) {
        throw new Error("The backend returned an invalid interview prep response.");
      }
      setResults(response);
      setExpandedQuestions(new Set());
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsLoading(false);
    }
  };

  const copyText = async (text) => {
    setCopyMessage("");
    try {
      await navigator.clipboard.writeText(text);
      setCopyMessage("Copied to clipboard.");
    } catch {
      setCopyMessage("Unable to copy. Check your browser clipboard permissions.");
    }
  };

  const allQuestions = results
    ? results.categories.flatMap((category) => category.questions)
    : [];
  const allQuestionIds = allQuestions.map((question) => `question-${question.number}`);
  const areAllExpanded =
    allQuestionIds.length > 0 &&
    allQuestionIds.every((questionId) => expandedQuestions.has(questionId));

  const toggleQuestion = (questionId) => {
    setExpandedQuestions((current) => {
      const next = new Set(current);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
  };

  const toggleAllQuestions = () => {
    setExpandedQuestions(areAllExpanded ? new Set() : new Set(allQuestionIds));
  };

  return (
    <div className="dashboard interview-prep-page">
      <aside className="sidebar">
        <h2>Elevanta</h2>
        <nav>
          <Link to="/student-dashboard">Dashboard</Link>
          <Link to="/student-profile">My Profile</Link>
          <Link to="/find-jobs">Find Jobs</Link>
          <Link to="/my-applications">My Applications</Link>
          <Link to="/ats-tracker">ATS Resume Tracker</Link>
          <Link to="/ai-interview-prep" className="active">Interview Prep</Link>
        </nav>
        <LogoutConfirmation sessionKey="elevantaSession" />
      </aside>

      <main className="dashboard-main interview-prep-main">
        <header className="dashboard-header">
          <div>
            <h1>Interview Prep</h1>
            <p>Practice role-aware questions and prepare clear, authentic answers.</p>
          </div>
        </header>

        <section className="interview-prep-panel">
          <div className="interview-prep-intro">
            <h2>Build your practice set</h2>
            <p>
              Add a role or job description, choose your experience level and select
              the areas you want to practice.
            </p>
          </div>

          <form className="interview-prep-form" onSubmit={generateQuestions}>
            <label className="prep-field">
              <span>Job title</span>
              <input
                type="text"
                name="jobTitle"
                value={form.jobTitle}
                onChange={updateForm}
                maxLength={120}
                placeholder="e.g. Frontend Developer"
              />
            </label>

            <label className="prep-field">
              <span>Job description <small>Optional if you entered a job title</small></span>
              <textarea
                name="jobDescription"
                value={form.jobDescription}
                onChange={updateForm}
                maxLength={5000}
                rows={5}
                placeholder="Paste a job description to make the practice set more relevant."
              />
              <small className="prep-character-count">{form.jobDescription.length}/5000</small>
            </label>

            <div className="prep-form-row">
              <label className="prep-field">
                <span>Experience level</span>
                <select
                  name="experienceLevel"
                  value={form.experienceLevel}
                  onChange={updateForm}
                >
                  <option value="fresher">Fresher</option>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="experienced">Experienced</option>
                </select>
              </label>

              <label className="prep-field">
                <span>Number of questions</span>
                <select
                  name="questionCount"
                  value={form.questionCount}
                  onChange={updateForm}
                >
                  <option value={10}>10 questions</option>
                  <option value={15}>15 questions</option>
                  <option value={20}>20 questions</option>
                  <option value={30}>30 questions</option>
                </select>
              </label>
            </div>

            <fieldset className="prep-categories">
              <legend>Question categories</legend>
              <p className="prep-category-note">
                Frequently Asked is a curated practice label, not a claim that a
                question is verified to appear in interviews.
              </p>
              <div className="prep-category-options">
                {CATEGORY_OPTIONS.map((category) => (
                  <label key={category.value}>
                    <input
                      type="checkbox"
                      checked={form.categories.includes(category.value)}
                      onChange={() => toggleCategory(category.value)}
                    />
                    <span>{category.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            {error && <p className="prep-message prep-error" role="alert">{error}</p>}

            <button className="prep-primary-button" type="submit" disabled={isLoading}>
              {isLoading ? "Preparing questions..." : "Generate Practice Questions"}
            </button>
          </form>
        </section>

        {isLoading && (
          <div className="prep-loading" role="status" aria-live="polite">
            <span className="prep-spinner" aria-hidden="true" />
            Preparing your practice set...
          </div>
        )}

        {results && !isLoading && (
          <section className="interview-prep-results" aria-live="polite">
            <div className="prep-results-heading">
              <div>
                <h2>Your practice set</h2>
                <p>
                  {allQuestions.length} questions for {results.jobTitle} -{" "}
                  {results.experienceLevel}
                </p>
              </div>
              <div className="prep-result-actions">
                <button
                  className="prep-secondary-button"
                  type="button"
                  onClick={toggleAllQuestions}
                >
                  {areAllExpanded ? "Collapse all" : "Expand all"}
                </button>
                <button
                  className="prep-secondary-button"
                  type="button"
                  onClick={() => copyText(allQuestions.map(getQuestionText).join("\n\n"))}
                >
                  Copy all
                </button>
                <button
                  className="prep-primary-button"
                  type="button"
                  onClick={() => generateQuestions()}
                  disabled={isLoading}
                >
                  Regenerate questions
                </button>
              </div>
            </div>

            <div className="prep-source">
              <strong>Curated Practice Questions</strong>
              <p>
                {results.notice ||
                  "These questions come from Elevanta's curated bank. Use the suggested answers as guidance and personalize them with your own experience."}
              </p>
            </div>

            {copyMessage && <p className="prep-message prep-copy-message" role="status">{copyMessage}</p>}

            {results.categories.map((category) => (
              <section className="prep-category" key={category.name}>
                <h3>{category.name}</h3>
                <div className="prep-question-list">
                  {category.questions.map((question) => {
                    const questionId = `question-${question.number}`;
                    const expanded = expandedQuestions.has(questionId);
                    return (
                      <article className="prep-question-card" key={questionId}>
                        <button
                          className="prep-question-toggle"
                          type="button"
                          aria-expanded={expanded}
                          onClick={() => toggleQuestion(questionId)}
                        >
                          <span className="prep-question-number">
                            Question {question.number}
                          </span>
                          <span className="prep-question-title">{question.question}</span>
                          <span className="prep-toggle-icon" aria-hidden="true">
                            {expanded ? "−" : "+"}
                          </span>
                        </button>

                        {expanded && (
                          <div className="prep-question-detail">
                            {question.scenario && (
                              <div>
                                <h4>Scenario</h4>
                                <p>{question.scenario}</p>
                              </div>
                            )}
                            {question.problemStatement && (
                              <div>
                                <h4>Problem statement</h4>
                                <p>{question.problemStatement}</p>
                              </div>
                            )}
                            {question.expectedInput && (
                              <div>
                                <h4>Expected input</h4>
                                <pre className="prep-code-block"><code>{question.expectedInput}</code></pre>
                              </div>
                            )}
                            {question.expectedOutput && (
                              <div>
                                <h4>Expected output</h4>
                                <pre className="prep-code-block"><code>{question.expectedOutput}</code></pre>
                              </div>
                            )}
                            {!question.solution && (
                              <div>
                                <h4>Suggested answer</h4>
                                <p>{question.answer}</p>
                              </div>
                            )}
                            {question.solution && (
                              <div>
                                <h4>Suggested solution</h4>
                                <pre className="prep-code-block"><code>{question.solution}</code></pre>
                              </div>
                            )}
                            {question.logic && (
                              <div>
                                <h4>Solution logic</h4>
                                <p>{question.logic}</p>
                              </div>
                            )}
                            {question.timeComplexity && (
                              <div>
                                <h4>Time complexity</h4>
                                <p>{question.timeComplexity}</p>
                              </div>
                            )}
                            {question.spaceComplexity && (
                              <div>
                                <h4>Space complexity</h4>
                                <p>{question.spaceComplexity}</p>
                              </div>
                            )}
                            {question.explanation && (
                              <div>
                                <h4>Why this works</h4>
                                <p>{question.explanation}</p>
                              </div>
                            )}
                            {question.example && (
                              <div>
                                <h4>Example</h4>
                                <p>{question.example}</p>
                              </div>
                            )}
                            {question.reasoning && (
                              <div>
                                <h4>What the interviewer is assessing</h4>
                                <p>{question.reasoning}</p>
                              </div>
                            )}
                            {question.tips && (
                              <div>
                                <h4>Personalization tip</h4>
                                <p>{question.tips}</p>
                              </div>
                            )}
                            <button
                              className="prep-copy-button"
                              type="button"
                              onClick={() => copyText(getQuestionText(question))}
                            >
                              Copy question and guidance
                            </button>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}

export default AIInterviewPrep;
