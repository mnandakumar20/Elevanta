import mongoose from "mongoose";

const salarySchema = new mongoose.Schema(
  {
    min: {
      type: Number,
      min: [0, "Minimum salary cannot be negative."],
    },
    max: {
      type: Number,
      min: [0, "Maximum salary cannot be negative."],
    },
  },
  { _id: false },
);

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Job title is required."],
      trim: true,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Company is required."],
    },
    description: {
      type: String,
      required: [true, "Job description is required."],
      trim: true,
    },
    location: {
      type: String,
      required: [true, "Job location is required."],
      trim: true,
    },
    jobType: {
      type: String,
      required: [true, "Job type is required."],
      enum: {
        values: ["full-time", "part-time", "internship", "contract"],
        message: "Job type must be full-time, part-time, internship, or contract.",
      },
    },
    workMode: {
      type: String,
      required: [true, "Work mode is required."],
      enum: {
        values: ["onsite", "hybrid", "remote"],
        message: "Work mode must be onsite, hybrid, or remote.",
      },
    },
    requiredSkills: {
      type: [{ type: String, trim: true }],
      default: [],
      validate: {
        validator: (skills) => skills.every((skill) => skill.length > 0),
        message: "Required skills cannot contain empty values.",
      },
    },
    experience: {
      type: String,
      trim: true,
      default: "Not specified",
    },
    salary: {
      type: salarySchema,
      default: undefined,
      validate: {
        validator: (salary) =>
          !salary ||
          salary.min == null ||
          salary.max == null ||
          salary.min <= salary.max,
        message: "Minimum salary cannot exceed maximum salary.",
      },
    },
    applicationDeadline: {
      type: Date,
    },
    status: {
      type: String,
      enum: {
        values: ["draft", "active", "closed"],
        message: "Job status must be draft, active, or closed.",
      },
      default: "draft",
    },
  },
  { timestamps: true },
);

jobSchema.index({ company: 1, status: 1 });

const Job = mongoose.models.Job || mongoose.model("Job", jobSchema);

export default Job;
