import assert from "node:assert/strict";
import { it } from "node:test";
import mongoose from "mongoose";
import { connectDB } from "../src/config/db.js";

it("requires MONGO_URI and reuses an in-flight database connection", async (context) => {
  const originalMongoUri = process.env.MONGO_URI;
  delete process.env.MONGO_URI;
  await assert.rejects(connectDB(), /MONGO_URI must be set/);

  process.env.MONGO_URI = "mongodb://localhost:27017/elevanta-test";
  let connectionAttempts = 0;
  context.mock.method(mongoose, "connect", async () => {
    connectionAttempts += 1;
    await new Promise((resolve) => setTimeout(resolve, 10));
    return mongoose;
  });

  try {
    const [first, second] = await Promise.all([connectDB(), connectDB()]);
    const third = await connectDB();

    assert.equal(first, mongoose);
    assert.equal(second, mongoose);
    assert.equal(third, mongoose);
    assert.equal(connectionAttempts, 1);
  } finally {
    if (originalMongoUri === undefined) delete process.env.MONGO_URI;
    else process.env.MONGO_URI = originalMongoUri;
  }
});
