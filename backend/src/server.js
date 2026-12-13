import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { createServer } from "node:http";
import { connectDB, disconnectDB, isDatabaseConnected } from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import jobRoutes from "./routes/jobRoutes.js";
import applicationRoutes from "./routes/applicationRoutes.js";
import interviewRoutes from "./routes/interviewRoutes.js";
import interviewPrepRoutes from "./routes/interviewPrepRoutes.js";

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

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

async function startServer() {
  await connectDB();

  const server = createServer(app);
  try {
    await new Promise((resolve, reject) => {
      const onListening = () => {
        server.off("error", onError);
        resolve();
      };
      const onError = (error) => {
        server.off("listening", onListening);
        reject(error);
      };
      server.once("listening", onListening);
      server.once("error", onError);
      server.listen(port);
    });
  } catch {
    await disconnectDB();
    throw new Error("HTTP server startup failed.");
  }

  console.log(`Elevanta backend is running on port ${port}`);
}

startServer().catch(() => {
  console.error("Backend startup failed. Verify MongoDB availability, MONGO_URI, and PORT.");
  process.exitCode = 1;
});
