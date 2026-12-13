import mongoose from "mongoose";
import User from "../models/User.js";

const PROFILE_FIELDS = [
  "fullName",
  "email",
  "dateOfBirth",
  "phone",
  "location",
  "college",
  "degree",
  "cgpa",
  "backlogs",
  "skills",
  "projects",
  "certifications",
];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function isValidDateOfBirth(value) {
  const match = DATE_PATTERN.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day &&
    value <= new Date().toISOString().slice(0, 10)
  );
}

function validateProfile(body) {
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    Object.keys(body).some((field) => !PROFILE_FIELDS.includes(field))
  ) {
    return { error: "Profile request contains invalid fields." };
  }

  const profile = {};
  for (const field of PROFILE_FIELDS) {
    const value = body[field] ?? "";
    if (typeof value !== "string") {
      return { error: `${field} must be a string.` };
    }
    profile[field] = value.trim();
  }

  if (!profile.fullName) {
    return { error: "Full name is required." };
  }
  if (profile.email && !EMAIL_PATTERN.test(profile.email)) {
    return { error: "Enter a valid email address." };
  }
  if (profile.dateOfBirth && !isValidDateOfBirth(profile.dateOfBirth)) {
    return { error: "Enter a valid date of birth that is not in the future." };
  }
  if (profile.phone && profile.phone.replace(/\D/g, "").length < 7) {
    return { error: "Enter a valid phone number." };
  }
  if (profile.cgpa) {
    const cgpa = Number(profile.cgpa);
    if (!Number.isFinite(cgpa) || cgpa < 0 || cgpa > 10) {
      return { error: "CGPA must be between 0 and 10." };
    }
  }
  if (profile.backlogs && !/^\d+$/.test(profile.backlogs)) {
    return { error: "Backlogs must be 0 or a positive whole number." };
  }

  return { profile };
}

export async function getStudentProfile(req, res) {
  try {
    const user = await User.findOne({ _id: req.user.id, role: "student" }).select("profile");
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Student account not found.",
      });
    }

    return res.status(200).json({
      success: true,
      profile: user.profile?.toObject() ?? null,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to load your profile right now.",
    });
  }
}

export async function updateStudentProfile(req, res) {
  const validation = validateProfile(req.body);
  if (validation.error) {
    return res.status(400).json({
      success: false,
      message: validation.error,
    });
  }

  try {
    const user = await User.findOne({ _id: req.user.id, role: "student" });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Student account not found.",
      });
    }

    user.profile = validation.profile;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Profile saved successfully.",
      profile: user.profile.toObject(),
    });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({
        success: false,
        message: "Please check the provided profile details.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to save your profile right now.",
    });
  }
}
