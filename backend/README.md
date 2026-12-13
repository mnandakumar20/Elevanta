# Elevanta Backend

## Interview Prep

`POST /api/interview-prep/generate` requires a valid student Bearer token. It accepts a job title and/or description, experience level, a question count (10, 15, 20, or 30), and one or more categories (`technical`, `frequent`, `coding`, `scenario`, `hr`). Requests are limited to 10 per student per 15-minute window in each backend process.

The feature uses Elevanta's curated question bank only. It does not send job details to an external provider or generate AI content. It recognizes role and technology terms in the title and description, combines those with broad skills implied by the role family, and filters out unsupported technology-specific questions. It selects at most one question per bank concept, then redistributes any unused category allocation among the selected categories. If the bank cannot supply the requested number of distinct relevant questions, the response notice reports that limitation.

The question categories include technical fundamentals, frequently encountered technical practice prompts, coding and problem-solving challenges with sample I/O and complexity notes, practical scenarios, and the existing HR/behavioral prompts. "Frequently Asked" is a practice category label only; it is not a claim about verified interview frequency or a guarantee that a question will appear.

The response identifies the source as "Curated Practice Questions." No external AI provider or AI credentials are required.
