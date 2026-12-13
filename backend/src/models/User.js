import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import mongoose from "mongoose";

const scrypt = promisify(scryptCallback);
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_HASH_LENGTH = 64;

async function hashPassword(password) {
  if (typeof password !== "string" || password.length < 8) {
    throw new Error("Password must be at least 8 characters long.");
  }

  const salt = randomBytes(16).toString("hex");
  const derivedKey = await scrypt(password, salt, PASSWORD_HASH_LENGTH);
  return `scrypt:${salt}:${derivedKey.toString("hex")}`;
}

function removePassword(_document, result) {
  delete result.password;
  return result;
}

function isPasswordPath(path) {
  return path === "password" || path.startsWith("password.");
}

async function hashPasswordInUpdate(update) {
  if (Array.isArray(update)) {
    if (JSON.stringify(update).includes('"password"')) {
      throw new Error("Password changes must use a supported update operator or document save.");
    }
    return;
  }
  if (!update || typeof update !== "object") return;

  const operators = Object.keys(update).filter((key) => key.startsWith("$"));
  if (operators.length === 0) {
    const passwordPath = Object.keys(update).find(isPasswordPath);
    if (passwordPath) {
      if (passwordPath !== "password") {
        throw new Error("Password must be set as a complete field.");
      }
      update.password = await hashPassword(update.password);
    }
    return;
  }

  for (const operator of operators) {
    const fields = update[operator];
    if (!fields || typeof fields !== "object" || Array.isArray(fields)) continue;

    const passwordPath = Object.keys(fields).find(isPasswordPath);
    const renameTargetsPassword =
      operator === "$rename" && Object.values(fields).includes("password");
    if (!passwordPath && !renameTargetsPassword) continue;

    if (
      !["$set", "$setOnInsert"].includes(operator) ||
      passwordPath !== "password" ||
      renameTargetsPassword
    ) {
      throw new Error("Password changes must use $set or $setOnInsert with the complete password field.");
    }
    fields.password = await hashPassword(fields.password);
  }
}

const studentProfileSchema = new mongoose.Schema(
  {
    fullName: { type: String, trim: true, default: "" },
    email: { type: String, trim: true, lowercase: true, default: "" },
    dateOfBirth: { type: String, default: "" },
    phone: { type: String, trim: true, default: "" },
    location: { type: String, trim: true, default: "" },
    college: { type: String, trim: true, default: "" },
    degree: { type: String, trim: true, default: "" },
    cgpa: { type: String, trim: true, default: "" },
    backlogs: { type: String, trim: true, default: "" },
    skills: { type: String, trim: true, default: "" },
    projects: { type: String, trim: true, default: "" },
    certifications: { type: String, trim: true, default: "" },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required."],
      trim: true,
      minlength: [2, "Name must be at least 2 characters long."],
    },
    email: {
      type: String,
      required: [true, "Email is required."],
      unique: true,
      lowercase: true,
      trim: true,
      validate: {
        validator: (value) => EMAIL_PATTERN.test(value),
        message: "Please provide a valid email address.",
      },
    },
    password: {
      type: String,
      required: [true, "Password is required."],
      minlength: [8, "Password must be at least 8 characters long."],
      select: false,
    },
    role: {
      type: String,
      required: [true, "Role is required."],
      enum: {
        values: ["student", "company", "admin"],
        message: "Role must be student, company, or admin.",
      },
      default: "student",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    profile: {
      type: studentProfileSchema,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: removePassword },
    toObject: { transform: removePassword },
  },
);

userSchema.pre("save", async function hashPasswordBeforeSave() {
  if (!this.isModified("password")) return;
  this.password = await hashPassword(this.password);
});

userSchema.method("comparePassword", async function comparePassword(candidatePassword) {
  try {
    if (typeof candidatePassword !== "string" || typeof this.password !== "string") {
      return false;
    }

    const parts = this.password.split(":");
    if (
      parts.length !== 3 ||
      parts[0] !== "scrypt" ||
      !/^[a-f\d]{32}$/i.test(parts[1]) ||
      !/^[a-f\d]{128}$/i.test(parts[2])
    ) {
      return false;
    }

    const storedHash = Buffer.from(parts[2], "hex");
    const candidateHash = await scrypt(candidatePassword, parts[1], storedHash.length);
    return timingSafeEqual(candidateHash, storedHash);
  } catch {
    return false;
  }
});

userSchema.pre("insertMany", function hashInsertedPasswords(next, documents) {
  Promise.all(
    documents.map(async (document) => {
      if (Object.hasOwn(document, "password")) {
        document.password = await hashPassword(document.password);
      }
    }),
  ).then(() => next(), next);
});

for (const operation of [
  "findOneAndUpdate",
  "updateOne",
  "updateMany",
  "replaceOne",
  "findOneAndReplace",
]) {
  userSchema.pre(operation, async function hashUpdatedPassword() {
    const update = this.getUpdate();
    await hashPasswordInUpdate(update);
    this.setUpdate(update);
  });
}

const User = mongoose.models.User || mongoose.model("User", userSchema);

export default User;
