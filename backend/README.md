# Elevanta Backend

## MongoDB Atlas

The backend connects using `MONGO_URI` from `backend/.env`. Set it to the Atlas
connection string for the `elevenat` database:

```env
MONGO_URI=mongodb+srv://<database-user>:<url-encoded-password>@cluster0.s4uqmby.mongodb.net/elevenat
```

Replace the placeholders with the database user and password configured in
Atlas. URL-encode special characters in the password. Also allow your current
IP address in the Atlas project's Network Access settings. Keep `backend/.env`
private; do not commit database credentials.

## Vercel deployment

Set the Vercel project's **Root Directory** to `backend` and use the Express
framework preset. Vercel serves the default Express export from `src/app.js`
as a serverless function; no persistent listener or path rewrites are needed.
The existing `npm run dev` and `npm start` scripts continue to use
`src/server.js` for local development.

Add these variables in Vercel's Environment Variables settings for each
deployment environment; the ignored local `.env` file is not uploaded:

- `MONGO_URI` (required; Atlas connection string)
- `JWT_SECRET` (required)
- `JWT_EXPIRES_IN` (required)
- `FRONTEND_URL` (optional; allowed frontend origin)
- `AI_ENABLED`, `AI_PROVIDER`, `GEMINI_API_KEY`, and `GEMINI_MODEL` (optional;
  only if enabling an external interview-prep provider)

Do not set `PORT` for Vercel. Local MongoDB development remains supported by
setting `MONGO_URI` to a local connection string in the local environment.

## Interview Prep

`POST /api/interview-prep/generate` requires a valid student Bearer token. It accepts a job title and/or description, experience level, a question count (10, 15, 20, or 30), and one or more categories (`technical`, `frequent`, `coding`, `scenario`, `hr`). Requests are limited to 10 per student per 15-minute window in each backend process.

The feature uses Elevanta's curated question bank only. It does not send job details to an external provider or generate AI content. It recognizes role and technology terms in the title and description, combines those with broad skills implied by the role family, and filters out unsupported technology-specific questions. It selects at most one question per bank concept, then redistributes any unused category allocation among the selected categories. If the bank cannot supply the requested number of distinct relevant questions, the response notice reports that limitation.

The question categories include technical fundamentals, frequently encountered technical practice prompts, coding and problem-solving challenges with sample I/O and complexity notes, practical scenarios, and the existing HR/behavioral prompts. "Frequently Asked" is a practice category label only; it is not a claim about verified interview frequency or a guarantee that a question will appear.

The response identifies the source as "Curated Practice Questions." No external AI provider or AI credentials are required.
