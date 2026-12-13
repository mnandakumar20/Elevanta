import { generateInterviewPrep } from "../services/interviewPrepService.js";

const ALLOWED_FIELDS = new Set([
  "jobTitle",
  "jobDescription",
  "experienceLevel",
  "questionCount",
  "categories",
]);
const EXPERIENCE_LEVELS = new Set([
  "fresher",
  "beginner",
  "intermediate",
  "experienced",
]);
const CATEGORIES = new Set([
  "technical",
  "frequent",
  "coding",
  "scenario",
  "hr",
]);
const QUESTION_COUNTS = new Set([10, 15, 20, 30]);

export function validateInterviewPrepInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Provide interview prep details." };
  }

  if (Object.keys(body).some((field) => !ALLOWED_FIELDS.has(field))) {
    return { error: "The request includes an unsupported field." };
  }

  const jobTitle = typeof body.jobTitle === "string" ? body.jobTitle.trim() : "";
  const jobDescription =
    typeof body.jobDescription === "string" ? body.jobDescription.trim() : "";

  if (body.jobTitle !== undefined && typeof body.jobTitle !== "string") {
    return { error: "Job title must be text." };
  }
  if (body.jobDescription !== undefined && typeof body.jobDescription !== "string") {
    return { error: "Job description must be text." };
  }
  if (jobTitle.length > 120) {
    return { error: "Job title must be 120 characters or fewer." };
  }
  if (jobDescription.length > 5000) {
    return { error: "Job description must be 5,000 characters or fewer." };
  }
  if (!jobTitle && !jobDescription) {
    return { error: "Enter a job title or job description to personalize your questions." };
  }
  if (!EXPERIENCE_LEVELS.has(body.experienceLevel)) {
    return { error: "Choose a valid experience level." };
  }
  if (!QUESTION_COUNTS.has(body.questionCount)) {
    return { error: "Choose 10, 15, 20, or 30 questions." };
  }
  if (
    !Array.isArray(body.categories) ||
    body.categories.length === 0 ||
    body.categories.some((category) => !CATEGORIES.has(category)) ||
    new Set(body.categories).size !== body.categories.length
  ) {
    return { error: "Choose one or more valid question categories." };
  }

  return {
    value: {
      jobTitle,
      jobDescription,
      experienceLevel: body.experienceLevel,
      questionCount: body.questionCount,
      categories: body.categories,
    },
  };
}

export async function generateInterviewPrepQuestions(req, res) {
  const validation = validateInterviewPrepInput(req.body);
  if (validation.error) {
    return res.status(400).json({
      success: false,
      message: validation.error,
    });
  }

  try {
    const result = await generateInterviewPrep(validation.value);
    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Interview questions could not be generated. Please try again.",
    });
  }
}
