import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const shouldLogDiagnostics = process.env.NODE_ENV !== "production";

function redactDiagnosticMessage(message, sensitiveValues) {
  const redactedMessage = sensitiveValues.reduce(
    (currentMessage, value) =>
      value ? currentMessage.split(value).join("[REDACTED]") : currentMessage,
    message,
  );

  return redactedMessage
    .replace(/scrypt:[a-f\d]{32}:[a-f\d]{128}/gi, "scrypt:[REDACTED]")
    .replace(/\b[a-f\d]{128}\b/gi, "[REDACTED]")
    .replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi, "[REDACTED_MONGODB_URI]");
}

export async function register(req, res) {
  const { name, email, password, role } = req.body ?? {};

  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    typeof role !== "string" ||
    !name.trim() ||
    !email.trim() ||
    !password ||
    !role.trim()
  ) {
    return res.status(400).json({
      success: false,
      message: "Name, email, password, and role are required.",
    });
  }

  const normalizedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedRole = role.trim().toLowerCase();

  if (normalizedName.length < 2) {
    return res.status(400).json({
      success: false,
      message: "Name must be at least 2 characters long.",
    });
  }

  if (!EMAIL_PATTERN.test(normalizedEmail)) {
    return res.status(400).json({
      success: false,
      message: "Please provide a valid email address.",
    });
  }

  if (password.length < 8) {
    return res.status(400).json({
      success: false,
      message: "Password must be at least 8 characters long.",
    });
  }

  if (!["student", "company"].includes(normalizedRole)) {
    return res.status(400).json({
      success: false,
      message: "Role must be student or company.",
    });
  }

  try {
    if (shouldLogDiagnostics) {
      console.info("[registration] checking duplicate email");
    }
    const existingUser = await User.findOne({ email: normalizedEmail }).select("_id");
    if (shouldLogDiagnostics) {
      console.info("[registration] duplicate-email query completed");
    }
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const user = new User({
      name: normalizedName,
      email: normalizedEmail,
      password,
      role: normalizedRole,
    });
    if (shouldLogDiagnostics) {
      console.info("[registration] saving user");
    }
    await user.save();
    if (shouldLogDiagnostics) {
      console.info("[registration] user saved");
    }

    return res.status(201).json({
      success: true,
      message: "Account created successfully.",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    if (shouldLogDiagnostics) {
      const errorName = error instanceof Error ? error.name : "UnknownError";
      const errorMessage =
        error instanceof Error ? error.message : "A non-Error value was thrown.";
      const safeErrorMessage = redactDiagnosticMessage(errorMessage, [
        name,
        email,
        password,
        normalizedName,
        normalizedEmail,
      ]);
      console.error(`[registration] ${errorName}: ${safeErrorMessage}`);
    }

    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    if (error instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({
        success: false,
        message: "Please check the provided registration details.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to register your account right now.",
    });
  }
}

export async function login(req, res) {
  const { email, password } = req.body ?? {};

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password
  ) {
    return res.status(400).json({
      success: false,
      message: "Email and password are required.",
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(normalizedEmail)) {
    return res.status(400).json({
      success: false,
      message: "Please provide a valid email address.",
    });
  }

  const jwtSecret = process.env.JWT_SECRET;
  const jwtExpiresIn = process.env.JWT_EXPIRES_IN;
  if (!jwtSecret || !jwtExpiresIn) {
    return res.status(500).json({
      success: false,
      message: "Login service is not configured.",
    });
  }

  try {
    const user = await User.findOne({ email: normalizedEmail }).select("+password");
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const token = jwt.sign(
      { sub: user.id, role: user.role },
      jwtSecret,
      { expiresIn: jwtExpiresIn },
    );

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to log in right now.",
    });
  }
}

export function getMe(req, res) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication is required.",
    });
  }

  const { id, name, email, role } = req.user;
  return res.status(200).json({
    success: true,
    user: { id, name, email, role },
  });
}
