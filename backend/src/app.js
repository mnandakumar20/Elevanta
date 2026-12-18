import "dotenv/config";
import cors from "cors";
import express from "express";
import { connectDB, isDatabaseConnected } from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import jobRoutes from "./routes/jobRoutes.js";
import applicationRoutes from "./routes/applicationRoutes.js";
import interviewRoutes from "./routes/interviewRoutes.js";
import interviewPrepRoutes from "./routes/interviewPrepRoutes.js";

const app = express();

const allowedOrigins = new Set([
  "http://localhost:5173",
  "https://elevanta20.netlify.app",
]);
if (process.env.FRONTEND_URL) {
  const frontendUrl = new URL(process.env.FRONTEND_URL);
  if (frontendUrl.protocol !== "http:" && frontendUrl.protocol !== "https:") {
    throw new Error("FRONTEND_URL must use HTTP or HTTPS.");
  }
  allowedOrigins.add(frontendUrl.origin);
}

app.use(cors({ origin: [...allowedOrigins] }));
app.use(express.json());

app.use("/api", async (req, res, next) => {
  if (req.path === "/health") {
    return next();
  }

  try {
    await connectDB();
    return next();
  } catch {
    return res.status(503).json({
      success: false,
      message: "Database connection is unavailable.",
    });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/interviews", interviewRoutes);
app.use("/api/interview-prep", interviewPrepRoutes);

app.get("/api/health", (_request, response) => {
  response.json({
    success: true,
    message: "Elevanta backend is running",
  });
});

app.get("/api/db-health", (_request, response) => {
  const connected = isDatabaseConnected();
  response.status(connected ? 200 : 503).json({
    success: connected,
    message: connected ? "Database connection is active" : "Database connection is unavailable",
  });
});

export default app;
