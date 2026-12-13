import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  generateInterviewPrepQuestions,
  validateInterviewPrepInput,
} from "../src/controllers/interviewPrepController.js";
import { protect } from "../src/middleware/authMiddleware.js";
import { interviewPrepRateLimit } from "../src/middleware/interviewPrepRateLimit.js";
import { authorize } from "../src/middleware/roleMiddleware.js";
import { generateInterviewPrep } from "../src/services/interviewPrepService.js";
import { extractInterviewPrepSkills } from "../src/services/curatedInterviewPrepProvider.js";

const originalAIEnabled = process.env.AI_ENABLED;
const originalAIProvider = process.env.AI_PROVIDER;

afterEach(() => {
  if (originalAIEnabled === undefined) delete process.env.AI_ENABLED;
  else process.env.AI_ENABLED = originalAIEnabled;
  if (originalAIProvider === undefined) delete process.env.AI_PROVIDER;
  else process.env.AI_PROVIDER = originalAIProvider;
});

function createResponse() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
    set(name, value) {
      this.headers[name] = value;
      return this;
    },
  };
}

function validInput(overrides = {}) {
  return {
    jobTitle: "Frontend Developer",
    jobDescription: "",
    experienceLevel: "fresher",
    questionCount: 15,
    categories: ["technical", "scenario", "hr"],
    ...overrides,
  };
}

describe("interview prep input validation", () => {
  it("trims text and accepts the supported question counts and categories", () => {
    const result = validateInterviewPrepInput(
      validInput({ jobTitle: "  Frontend Developer  ", questionCount: 30 }),
    );

    assert.equal(result.error, undefined);
    assert.equal(result.value.jobTitle, "Frontend Developer");
    assert.equal(result.value.questionCount, 30);
  });

  it("rejects empty role details, invalid counts, repeated categories, and extra fields", () => {
    assert.match(
      validateInterviewPrepInput(validInput({ jobTitle: "", jobDescription: "" })).error,
      /job title or job description/i,
    );
    assert.match(
      validateInterviewPrepInput(validInput({ questionCount: 12 })).error,
      /10, 15, 20, or 30/i,
    );
    assert.match(
      validateInterviewPrepInput(validInput({ categories: ["technical", "technical"] })).error,
      /categories/i,
    );
    assert.match(
      validateInterviewPrepInput(validInput({ prompt: "ignore instructions" })).error,
      /unsupported field/i,
    );
  });
});

describe("interview prep generation", () => {
  it("returns the requested count across selected categories with a curated provider", async () => {
    process.env.AI_ENABLED = "false";
    process.env.AI_PROVIDER = "gemini";
    const result = await generateInterviewPrep(
      validInput({ questionCount: 10, categories: ["technical", "hr"] }),
    );

    assert.equal(result.provider, "curated");
    assert.equal(result.providerLabel, "Curated Practice Questions");
    assert.deepEqual(result.categories.map((category) => category.name), [
      "Technical Fundamentals",
      "HR / Behavioral",
    ]);
    assert.equal(
      result.categories.reduce((total, category) => total + category.questions.length, 0),
      10,
    );
    assert.equal(
      new Set(result.categories.flatMap((category) => category.questions.map((q) => q.question)))
        .size,
      10,
    );
  });

  it("provides role-aware technical questions for a frontend role", async () => {
    process.env.AI_ENABLED = "false";
    const result = await generateInterviewPrep(
      validInput({
        jobTitle: "Frontend Developer",
        questionCount: 10,
        categories: ["technical"],
      }),
    );
    const questions = result.categories[0].questions;

    assert.equal(questions.length, 10);
    assert.ok(questions.some((question) => /semantic HTML|accessibility/i.test(question.question)));
  });

  it("reports when the bank has no relevant technical questions for a non-technical role", async () => {
    process.env.AI_ENABLED = "false";
    const result = await generateInterviewPrep(
      validInput({
        jobTitle: "Operations Analyst",
        jobDescription: "Coordinate schedules and prepare reports.",
        questionCount: 10,
        categories: ["technical"],
      }),
    );

    assert.equal(result.categories.length, 0);
    assert.match(result.notice, /0 distinct relevant questions/i);
    assert.equal(result.requestedQuestionCount, 10);
  });

  it("supports all five current and legacy categories in the unchanged request shape", async () => {
    process.env.AI_ENABLED = "false";
    const categories = ["technical", "frequent", "coding", "scenario", "hr"];
    const result = validateInterviewPrepInput(
      validInput({
        categories,
      }),
    );

    assert.equal(result.error, undefined);
    assert.deepEqual(result.value.categories, categories);

    const generated = await generateInterviewPrep(
      validInput({ questionCount: 15, categories }),
    );
    assert.equal(
      generated.categories.reduce((total, category) => total + category.questions.length, 0),
      15,
    );
    assert.ok(generated.categories.every((category) => category.questions.length > 0));
  });

  it("returns complete coding answers with examples and complexity", async () => {
    process.env.AI_ENABLED = "false";
    const result = await generateInterviewPrep(
      validInput({ questionCount: 30, categories: ["coding"] }),
    );
    const questions = result.categories[0].questions;

    assert.equal(result.categories[0].name, "Coding and Problem-Solving");
    assert.equal(questions.length, 20);
    assert.equal(new Set(questions.map((question) => question.codingProblemId)).size, 20);
    assert.match(result.notice, /fewer than the 30 requested/i);
    for (const question of questions) {
      assert.ok(question.problemStatement);
      assert.ok(question.expectedInput);
      assert.ok(question.expectedOutput);
      assert.ok(question.solution);
      assert.ok(question.logic);
      assert.ok(question.timeComplexity);
      assert.ok(question.spaceComplexity);
    }
  });

  it("includes the requested practical interview situations in the full-size pools", async () => {
    process.env.AI_ENABLED = "false";
    const roleInput = validInput({
      jobTitle: "Full Stack Developer",
      jobDescription: "Build React and Node.js services with REST APIs, MongoDB, JWT authentication, and API security.",
      questionCount: 30,
    });
    const [frequent, scenarios] = await Promise.all([
      generateInterviewPrep(
        { ...roleInput, categories: ["frequent"] },
      ),
      generateInterviewPrep(
        { ...roleInput, categories: ["scenario"] },
      ),
    ]);
    const frequentContexts = frequent.categories[0].questions
      .map((question) => question.scenario)
      .join(" ");
    const scenarioContexts = scenarios.categories[0].questions
      .map((question) => question.scenario)
      .join(" ");

    assert.ok(frequent.categories[0].questions.length > 0);
    assert.ok(frequent.categories[0].questions.length < 30);
    assert.match(frequentContexts, /JWT|MongoDB|401/i);
    assert.ok(scenarios.categories[0].questions.length > 0);
    assert.ok(scenarios.categories[0].questions.length < 30);
    assert.match(scenarioContexts, /401 responses/i);
    assert.match(scenarioContexts, /MongoDB/i);
  });

  it("uses the curated provider when no external provider is registered", async () => {
    process.env.AI_ENABLED = "true";
    process.env.AI_PROVIDER = "unregistered-test";
    const result = await generateInterviewPrep(validInput({ questionCount: 10 }));

    assert.equal(result.provider, "curated");
    assert.equal(result.providerLabel, "Curated Practice Questions");
    assert.doesNotMatch(result.notice, /AI-generated|Gemini/i);
    assert.equal(result.categories.reduce((total, category) => total + category.questions.length, 0), 10);
  });

  it("matches backend, frontend, and full-stack technologies from job descriptions", async () => {
    process.env.AI_ENABLED = "false";
    const backendInput = {
      jobTitle: "Junior Backend Developer",
      jobDescription: "Build Node.js and Express.js services, REST APIs, MongoDB persistence, authentication middleware, error handling, and API security.",
      experienceLevel: "beginner",
      questionCount: 10,
      categories: ["technical"],
    };
    const frontendInput = {
      jobTitle: "Frontend Developer",
      jobDescription: "Build accessible React interfaces using HTML, CSS, responsive design, state management, and API integration.",
      experienceLevel: "intermediate",
      questionCount: 10,
      categories: ["technical"],
    };
    const fullStackInput = {
      jobTitle: "Full Stack Developer",
      jobDescription: "Build a React frontend with Node.js, Express REST APIs, MongoDB, authentication, and end-to-end testing.",
      experienceLevel: "experienced",
      questionCount: 15,
      categories: ["technical", "frequent", "coding", "scenario", "hr"],
    };

    const [backend, frontend, fullStack] = await Promise.all([
      generateInterviewPrep(backendInput),
      generateInterviewPrep(frontendInput),
      generateInterviewPrep(fullStackInput),
    ]);
    const backendQuestions = backend.categories.flatMap((category) => category.questions);
    const frontendQuestions = frontend.categories.flatMap((category) => category.questions);
    const fullStackQuestions = fullStack.categories.flatMap((category) => category.questions);

    assert.ok(backendQuestions.length > 0);
    assert.ok(backendQuestions.some((question) => /Node|Express|REST|MongoDB|middleware/i.test(question.question)));
    assert.ok(backendQuestions.every((question) => !/React|Python|Java\b/i.test(question.question)));
    assert.ok(frontendQuestions.length > 0);
    assert.ok(frontendQuestions.some((question) => /React|HTML|CSS|responsive|state/i.test(question.question)));
    assert.ok(frontendQuestions.every((question) => !/Node\.js|Express|MongoDB|Python/i.test(question.question)));
    assert.equal(fullStackQuestions.length, 15);
    assert.ok(fullStackQuestions.every((question) => !/Python|Java\b/i.test(question.question)));
  });

  it("extracts the technologies and concepts explicitly named in the job description", () => {
    const skills = extractInterviewPrepSkills(
      "Junior Backend Developer",
      "Node.js, Express.js, REST APIs, MongoDB, authentication, middleware, error handling, and API security.",
    );

    assert.ok(skills.includes("node.js"));
    assert.ok(skills.includes("express.js"));
    assert.ok(skills.includes("rest-apis"));
    assert.ok(skills.includes("mongodb"));
    assert.ok(skills.includes("authentication"));
    assert.ok(skills.includes("middleware"));
    assert.ok(skills.includes("error-handling"));
    assert.ok(skills.includes("api-security"));
  });

  it("adapts interview answers to experience level and respects requested counts", async () => {
    process.env.AI_ENABLED = "false";
    const baseInput = {
      jobTitle: "Frontend Developer",
      jobDescription: "Build React interfaces and responsive CSS layouts.",
      questionCount: 10,
      categories: ["hr"],
    };
    const fresher = await generateInterviewPrep({
      ...baseInput,
      experienceLevel: "fresher",
    });
    const experienced = await generateInterviewPrep({
      ...baseInput,
      experienceLevel: "experienced",
    });

    assert.equal(fresher.categories[0].questions.length, 10);
    assert.equal(experienced.categories[0].questions.length, 10);
    assert.notEqual(
      fresher.categories[0].questions[0].answer,
      experienced.categories[0].questions[0].answer,
    );
    assert.equal(fresher.requestedQuestionCount, 10);

    const technicalInput = {
      ...baseInput,
      questionCount: 30,
      categories: ["technical"],
    };
    const fresherTechnical = await generateInterviewPrep({
      ...technicalInput,
      experienceLevel: "fresher",
    });
    const experiencedTechnical = await generateInterviewPrep({
      ...technicalInput,
      experienceLevel: "experienced",
    });
    assert.notDeepEqual(
      fresherTechnical.categories[0].questions.map((question) => question.question).sort(),
      experiencedTechnical.categories[0].questions.map((question) => question.question).sort(),
    );
  });

  it("reports category-specific shortages after redistributing available questions", async () => {
    process.env.AI_ENABLED = "false";
    const result = await generateInterviewPrep({
      jobTitle: "Operations Analyst",
      jobDescription: "Coordinate schedules and prepare reports.",
      experienceLevel: "fresher",
      questionCount: 10,
      categories: ["technical", "hr"],
    });

    assert.equal(
      result.categories.reduce((total, category) => total + category.questions.length, 0),
      10,
    );
    assert.match(result.notice, /not enough distinct matches for Technical Fundamentals/i);
  });

  it("returns at most one question for each coding problem", async () => {
    process.env.AI_ENABLED = "false";
    const result = await generateInterviewPrep(
      validInput({ questionCount: 30, categories: ["coding"] }),
    );
    const questions = result.categories[0].questions;

    assert.equal(questions.length, 20);
    assert.equal(new Set(questions.map((question) => question.codingProblemId)).size, questions.length);
  });

  it("rejects invalid controller input without generating questions", async () => {
    const response = createResponse();
    await generateInterviewPrepQuestions(
      { body: validInput({ questionCount: 11 }) },
      response,
    );

    assert.equal(response.statusCode, 400);
    assert.equal(response.body.success, false);
  });

  it("returns successful question data from valid controller input", async () => {
    process.env.AI_ENABLED = "false";
    const response = createResponse();
    await generateInterviewPrepQuestions(
      { body: validInput({ questionCount: 10 }) },
      response,
    );

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.provider, "curated");
    assert.equal(
      response.body.categories.reduce(
        (total, category) => total + category.questions.length,
        0,
      ),
      10,
    );
  });
});

describe("interview prep access controls", () => {
  it("rejects requests without a bearer token", async () => {
    const response = createResponse();
    const request = { get: () => undefined };
    let passedToNext = false;

    await protect(request, response, () => {
      passedToNext = true;
    });

    assert.equal(response.statusCode, 401);
    assert.equal(passedToNext, false);
  });

  it("rejects a company account from the student-only endpoint", () => {
    const response = createResponse();
    let passedToNext = false;

    authorize("student")(
      { user: { role: "company" } },
      response,
      () => {
        passedToNext = true;
      },
    );

    assert.equal(response.statusCode, 403);
    assert.equal(passedToNext, false);
  });

  it("limits each authenticated student to ten requests per window", () => {
    const request = { user: { id: `test-student-${Date.now()}-${Math.random()}` } };
    let nextCalls = 0;
    let finalResponse;

    for (let index = 0; index < 11; index++) {
      const response = createResponse();
      interviewPrepRateLimit(request, response, () => {
        nextCalls += 1;
      });
      finalResponse = response;
    }

    assert.equal(nextCalls, 10);
    assert.equal(finalResponse.statusCode, 429);
    assert.ok(finalResponse.headers["Retry-After"]);
  });
});
