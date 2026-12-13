import mongoose from "mongoose";

const interviewSchema = new mongoose.Schema(
  {
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Application",
      required: [true, "Application is required."],
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Company is required."],
    },
    scheduledAt: {
      type: Date,
      required: [true, "Interview date and time are required."],
    },
    mode: {
      type: String,
      required: [true, "Interview mode is required."],
      enum: {
        values: ["online", "offline"],
        message: "Interview mode must be online or offline.",
      },
    },
    meetingLink: {
      type: String,
      trim: true,
      default: "",
    },
    location: {
      type: String,
      trim: true,
      default: "",
    },
    round: {
      type: String,
      trim: true,
      required: [true, "Interview round is required."],
      default: "Interview",
    },
    instructions: {
      type: String,
      trim: true,
      default: "",
      maxlength: [2000, "Interview instructions cannot exceed 2000 characters."],
    },
    status: {
      type: String,
      enum: {
        values: ["scheduled", "completed", "cancelled"],
        message: "Interview status is invalid.",
      },
      default: "scheduled",
    },
    feedback: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true },
);

interviewSchema.index(
  { application: 1 },
  { unique: true, partialFilterExpression: { status: "scheduled" } },
);

const Interview =
  mongoose.models.Interview || mongoose.model("Interview", interviewSchema);

export default Interview;
