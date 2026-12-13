import mongoose from "mongoose";

function createKeywordListPath() {
  return {
    type: [{ type: String, trim: true }],
    default: [],
    validate: {
      validator: (values) => values.every((value) => value.length > 0),
      message: "Analysis keyword and suggestion values cannot be empty.",
    },
  };
}

const atsAnalysisSchema = new mongoose.Schema(
  {
    matchedKeywords: createKeywordListPath(),
    missingKeywords: createKeywordListPath(),
    suggestions: createKeywordListPath(),
  },
  { _id: false },
);

const resumeSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Student is required."],
    },
    fileName: {
      type: String,
      required: [true, "File name is required."],
      trim: true,
    },
    fileUrl: {
      type: String,
      required: [true, "File reference is required."],
      trim: true,
    },
    fileSize: {
      type: Number,
      required: [true, "File size is required."],
      validate: {
        validator: (value) => value > 0,
        message: "File size must be greater than zero.",
      },
    },
    mimeType: {
      type: String,
      required: [true, "MIME type is required."],
      trim: true,
      enum: {
        values: ["application/pdf"],
        message: "Only PDF resumes are supported.",
      },
    },
    atsScore: {
      type: Number,
      min: [0, "ATS score cannot be less than 0."],
      max: [100, "ATS score cannot exceed 100."],
    },
    atsAnalysis: {
      type: atsAnalysisSchema,
      default: undefined,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
);

resumeSchema.index({ student: 1, uploadedAt: -1 });

const Resume = mongoose.models.Resume || mongoose.model("Resume", resumeSchema);

export default Resume;
