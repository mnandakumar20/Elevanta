import { createServer } from "node:http";
import { connectDB, disconnectDB } from "./config/db.js";
import app from "./app.js";
const port = process.env.PORT || 5000;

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
