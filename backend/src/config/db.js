import mongoose from "mongoose";

let connectionPromise;

mongoose.connection.on("disconnected", () => {
  connectionPromise = undefined;
});

export async function connectDB() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error("MONGO_URI must be set to connect to MongoDB.");
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  connectionPromise = mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 })
    .catch(() => {
      connectionPromise = undefined;
      throw new Error("MongoDB connection failed.");
    });

  return connectionPromise;
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

export async function disconnectDB() {
  await mongoose.disconnect();
  connectionPromise = undefined;
}
