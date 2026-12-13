import mongoose from "mongoose";

const applicationSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Student is required."],
    },
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Job",
      required: [true, "Job is required."],
    },
    status: {
      type: String,
      enum: {
        values: [
          "applied",
          "reviewing",
          "shortlisted",
          "interview",
          "selected",
          "rejected",
          "withdrawn",
        ],
        message: "Application status is invalid.",
      },
      default: "applied",
    },
    coverLetter: {
      type: String,
      trim: true,
      default: "",
    },
    appliedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
);

applicationSchema.index({ student: 1, job: 1 }, { unique: true });

const Application =
  mongoose.models.Application || mongoose.model("Application", applicationSchema);

export default Application;
