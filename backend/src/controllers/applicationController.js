import mongoose from "mongoose";
import Application from "../models/Application.js";
import Job from "../models/Job.js";

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
const COMPANY_APPLICATION_STATUSES = [
  "reviewing",
  "shortlisted",
  "interview",
  "selected",
  "rejected",
];

function isValidObjectId(id) {
  return typeof id === "string" && OBJECT_ID_PATTERN.test(id);
}

function parsePagination(query) {
  if (
    Object.keys(query).some((key) => !["page", "limit"].includes(key)) ||
    (query.page !== undefined && typeof query.page !== "string") ||
    (query.limit !== undefined && typeof query.limit !== "string")
  ) {
    return { error: "Pagination parameters are invalid." };
  }

  if (
    (query.page !== undefined && !/^[1-9]\d*$/.test(query.page)) ||
    (query.limit !== undefined && !/^[1-9]\d*$/.test(query.limit))
  ) {
    return { error: "Page and limit must be positive integers." };
  }

  const page = query.page === undefined ? 1 : Number(query.page);
  const limit = query.limit === undefined ? 10 : Number(query.limit);
  if (
    !Number.isSafeInteger(page) ||
    !Number.isSafeInteger(limit) ||
    limit > 100 ||
    !Number.isSafeInteger((page - 1) * limit)
  ) {
    return { error: "Pagination values are outside the allowed range." };
  }

  return { page, limit };
}

function sendValidationError(res, message) {
  return res.status(400).json({ success: false, message });
}

function sendDatabaseError(res, error) {
  if (
    error instanceof mongoose.Error.ValidationError ||
    error instanceof mongoose.Error.CastError
  ) {
    return sendValidationError(res, "Application data is invalid.");
  }

  return res.status(500).json({
    success: false,
    message: "Unable to complete the application request right now.",
  });
}

export async function applyForJob(req, res) {
  const { jobId } = req.params;
  if (!isValidObjectId(jobId)) {
    return sendValidationError(res, "Job ID is invalid.");
  }

  if (!req.user?.id) {
    return res.status(401).json({
      success: false,
      message: "Authentication is required.",
    });
  }

  const body = req.body ?? {};
  if (
    body === null ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    Object.keys(body).some((key) => key !== "coverLetter")
  ) {
    return sendValidationError(res, "Request body may only contain a cover letter.");
  }

  let coverLetter = "";
  if (body.coverLetter !== undefined) {
    if (typeof body.coverLetter !== "string") {
      return sendValidationError(res, "Cover letter must be a string.");
    }
    coverLetter = body.coverLetter.trim();
  }

  try {
    const job = await Job.findOne({ _id: jobId, status: "active" }).select("_id");
    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Active job not found.",
      });
    }

    const existingApplication = await Application.findOne({
      student: req.user.id,
      job: jobId,
    }).select("_id");
    if (existingApplication) {
      return res.status(409).json({
        success: false,
        message: "You have already applied to this job.",
      });
    }

    const application = await Application.create({
      student: req.user.id,
      job: jobId,
      coverLetter,
      status: "applied",
    });

    return res.status(201).json({
      success: true,
      message: "Application submitted successfully.",
      application,
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You have already applied to this job.",
      });
    }
    return sendDatabaseError(res, error);
  }
}

export async function getMyApplications(req, res) {
  const pagination = parsePagination(req.query);
  if (pagination.error) {
    return sendValidationError(res, pagination.error);
  }

  const { page, limit } = pagination;
  const filter = { student: req.user.id };
  try {
    const [applications, total] = await Promise.all([
      Application.find(filter)
        .select("job status coverLetter appliedAt createdAt updatedAt")
        .populate({
          path: "job",
          select: "title company location jobType workMode status",
        })
        .sort({ appliedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Application.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      applications,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return sendDatabaseError(res, error);
  }
}

export async function getApplicantsForCompanyJob(req, res) {
  const { jobId } = req.params;
  if (!isValidObjectId(jobId)) {
    return sendValidationError(res, "Job ID is invalid.");
  }

  const pagination = parsePagination(req.query);
  if (pagination.error) {
    return sendValidationError(res, pagination.error);
  }

  try {
    const job = await Job.findOne({
      _id: jobId,
      company: req.user.id,
    }).select("_id");
    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found.",
      });
    }

    const filter = { job: job._id };
    const { page, limit } = pagination;
    const [applications, total] = await Promise.all([
      Application.find(filter)
        .select("student job status coverLetter appliedAt createdAt updatedAt")
        .populate({ path: "student", select: "name email" })
        .sort({ appliedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Application.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      applications,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return sendDatabaseError(res, error);
  }
}

export async function updateApplicationStatus(req, res) {
  const { applicationId } = req.params;
  if (!isValidObjectId(applicationId)) {
    return sendValidationError(res, "Application ID is invalid.");
  }

  const body = req.body;
  if (
    body === null ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    Object.keys(body).length !== 1 ||
    Object.keys(body)[0] !== "status"
  ) {
    return sendValidationError(res, "Request body must contain only a status.");
  }
  if (
    typeof body.status !== "string" ||
    !COMPANY_APPLICATION_STATUSES.includes(body.status)
  ) {
    return sendValidationError(res, "Application status is invalid.");
  }

  try {
    const application = await Application.findById(applicationId).select("job");
    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    const job = await Job.findOne({
      _id: application.job,
      company: req.user.id,
    }).select("_id");
    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    const updatedApplication = await Application.findOneAndUpdate(
      { _id: applicationId, job: job._id },
      { $set: { status: body.status } },
      { new: true, runValidators: true },
    )
      .populate({ path: "student", select: "name email" })
      .lean();

    if (!updatedApplication) {
      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Application status updated successfully.",
      application: updatedApplication,
    });
  } catch (error) {
    return sendDatabaseError(res, error);
  }
}
