import mongoose from "mongoose";
import Application from "../models/Application.js";
import Interview from "../models/Interview.js";
import Job from "../models/Job.js";

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
const INTERVIEW_MODES = ["online", "offline"];
const INTERVIEW_STATUSES = ["scheduled", "completed", "cancelled"];
const SCHEDULE_FIELDS = new Set([
  "scheduledAt",
  "mode",
  "meetingLink",
  "location",
  "round",
  "instructions",
]);
const UPDATE_FIELDS = new Set([...SCHEDULE_FIELDS, "status", "feedback"]);
const SCHEDULE_CHANGE_FIELDS = [
  "scheduledAt",
  "mode",
  "meetingLink",
  "location",
  "round",
  "instructions",
];

function isValidObjectId(id) {
  return typeof id === "string" && OBJECT_ID_PATTERN.test(id);
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function sendValidationError(res, message) {
  return res.status(400).json({ success: false, message });
}

function sendDatabaseError(res, error) {
  if (
    error instanceof mongoose.Error.ValidationError ||
    error instanceof mongoose.Error.CastError
  ) {
    return sendValidationError(res, "Interview data is invalid.");
  }

  return res.status(500).json({
    success: false,
    message: "Unable to complete the interview request right now.",
  });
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

function parseScheduledAt(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  const scheduledAt = new Date(value);
  if (Number.isNaN(scheduledAt.getTime()) || scheduledAt.getTime() <= Date.now()) {
    return null;
  }
  return scheduledAt;
}

function isSafeMeetingLink(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && Boolean(url.hostname);
  } catch {
    return false;
  }
}

function validateSchedule(body, { partial = false, current = null } = {}) {
  if (!isPlainObject(body)) {
    return { error: "Request body must be an object." };
  }

  const fields = Object.keys(body);
  const allowedFields = partial ? UPDATE_FIELDS : SCHEDULE_FIELDS;
  if (fields.some((field) => !allowedFields.has(field))) {
    return { error: "Request contains unsupported interview fields." };
  }
  if (partial && fields.length === 0) {
    return { error: "At least one interview field must be provided." };
  }
  if (!partial && (!fields.includes("scheduledAt") || !fields.includes("mode"))) {
    return { error: "Interview date and mode are required." };
  }

  const updates = {};
  if (body.scheduledAt !== undefined) {
    const scheduledAt = parseScheduledAt(body.scheduledAt);
    if (!scheduledAt) {
      return { error: "Interview date must be a valid future date and time." };
    }
    updates.scheduledAt = scheduledAt;
  }

  if (body.mode !== undefined) {
    if (typeof body.mode !== "string" || !INTERVIEW_MODES.includes(body.mode)) {
      return { error: "Interview mode must be online or offline." };
    }
    updates.mode = body.mode;
  }

  for (const field of ["meetingLink", "location", "round", "instructions", "feedback"]) {
    if (body[field] === undefined) continue;
    if (typeof body[field] !== "string") {
      return { error: `${field} must be a string.` };
    }
    updates[field] = body[field].trim();
    if (field === "instructions" && updates[field].length > 2000) {
      return { error: "Interview instructions cannot exceed 2000 characters." };
    }
  }

  if (body.status !== undefined) {
    if (typeof body.status !== "string" || !INTERVIEW_STATUSES.includes(body.status)) {
      return { error: "Interview status is invalid." };
    }
    updates.status = body.status;
  }

  if (!partial && body.round === undefined) {
    updates.round = "Interview";
  }
  if (updates.round !== undefined && !updates.round) {
    return { error: "Interview round must be a non-empty string." };
  }

  const mode = updates.mode ?? current?.mode;
  const meetingLink = updates.meetingLink ?? current?.meetingLink ?? "";
  const location = updates.location ?? current?.location ?? "";

  if (mode === "online" && !isSafeMeetingLink(meetingLink)) {
    return { error: "Online interviews require a valid HTTP or HTTPS meeting link." };
  }
  if (mode === "offline" && !location) {
    return { error: "Offline interviews require a non-empty location." };
  }

  return { updates };
}

function populateInterviewDetails(query) {
  return query
    .populate({
      path: "application",
      select: "student job status appliedAt",
      populate: [
        { path: "student", select: "name email" },
        { path: "job", select: "title location jobType workMode" },
      ],
    })
    .populate({ path: "company", select: "name" });
}

async function findInterviewForCompany(interviewId, companyId) {
  const interview = await Interview.findOne({
    _id: interviewId,
    company: companyId,
  });
  if (!interview) return null;

  const application = await Application.findById(interview.application).select("job");
  if (!application) return null;

  const ownedJob = await Job.findOne({
    _id: application.job,
    company: companyId,
  }).select("_id");
  return ownedJob ? interview : null;
}

function sendPaginatedInterviews(res, interviews, page, limit, total) {
  return res.status(200).json({
    success: true,
    interviews,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}

export async function scheduleInterview(req, res) {
  const { applicationId } = req.query;
  if (
    Object.keys(req.query).some((key) => key !== "applicationId") ||
    typeof applicationId !== "string" ||
    !isValidObjectId(applicationId)
  ) {
    return sendValidationError(res, "A valid applicationId query parameter is required.");
  }

  const validation = validateSchedule(req.body);
  if (validation.error) {
    return sendValidationError(res, validation.error);
  }

  if (!req.user?.id) {
    return res.status(401).json({
      success: false,
      message: "Authentication is required.",
    });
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

    const existingInterview = await Interview.exists({
      application: application._id,
      status: "scheduled",
    });
    if (existingInterview) {
      return res.status(409).json({
        success: false,
        message: "An active interview is already scheduled for this application.",
      });
    }

    const interview = await Interview.create({
      ...validation.updates,
      application: application._id,
      company: req.user.id,
    });

    try {
      const updateResult = await Application.updateOne(
        { _id: application._id, job: job._id },
        { $set: { status: "interview" } },
      );
      if (updateResult.matchedCount !== 1) {
        await Interview.deleteOne({ _id: interview._id, company: req.user.id });
        return res.status(404).json({
          success: false,
          message: "Application not found.",
        });
      }
    } catch (error) {
      await Interview.deleteOne({ _id: interview._id, company: req.user.id });
      throw error;
    }

    return res.status(201).json({
      success: true,
      message: "Interview scheduled successfully.",
      interview,
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An active interview is already scheduled for this application.",
      });
    }
    return sendDatabaseError(res, error);
  }
}

export async function getCompanyInterviews(req, res) {
  const pagination = parsePagination(req.query);
  if (pagination.error) {
    return sendValidationError(res, pagination.error);
  }

  const { page, limit } = pagination;
  const filter = { company: req.user.id };
  try {
    const [interviews, total] = await Promise.all([
      populateInterviewDetails(
        Interview.find(filter)
          .sort({ scheduledAt: 1 })
          .skip((page - 1) * limit)
          .limit(limit),
      ).lean(),
      Interview.countDocuments(filter),
    ]);

    return sendPaginatedInterviews(res, interviews, page, limit, total);
  } catch (error) {
    return sendDatabaseError(res, error);
  }
}

export async function getMyInterviews(req, res) {
  const pagination = parsePagination(req.query);
  if (pagination.error) {
    return sendValidationError(res, pagination.error);
  }

  const { page, limit } = pagination;
  try {
    const applications = await Application.find({ student: req.user.id }).select("_id");
    const applicationIds = applications.map((application) => application._id);
    const filter = { application: { $in: applicationIds } };
    const [interviews, total] = await Promise.all([
      Interview.find(filter)
        .populate({
          path: "application",
          select: "student job status appliedAt",
          match: { student: req.user.id },
          populate: {
            path: "job",
            select: "title location jobType workMode company",
            populate: { path: "company", select: "name" },
          },
        })
        .populate({ path: "company", select: "name" })
        .sort({ scheduledAt: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Interview.countDocuments(filter),
    ]);

    return sendPaginatedInterviews(
      res,
      interviews.filter((interview) => interview.application),
      page,
      limit,
      total,
    );
  } catch (error) {
    return sendDatabaseError(res, error);
  }
}

export async function updateInterview(req, res) {
  const { interviewId } = req.params;
  if (!isValidObjectId(interviewId)) {
    return sendValidationError(res, "Interview ID is invalid.");
  }

  if (!isPlainObject(req.body)) {
    return sendValidationError(res, "Request body must be an object.");
  }

  try {
    const interview = await findInterviewForCompany(interviewId, req.user.id);
    if (!interview) {
      return res.status(404).json({
        success: false,
        message: "Interview not found.",
      });
    }

    const validation = validateSchedule(req.body, {
      partial: true,
      current: interview,
    });
    if (validation.error) {
      return sendValidationError(res, validation.error);
    }

    const changesScheduling = SCHEDULE_CHANGE_FIELDS.some((field) =>
      Object.hasOwn(validation.updates, field),
    );
    if (interview.status === "cancelled" && changesScheduling) {
      return sendValidationError(res, "Cancelled interviews cannot be rescheduled.");
    }
    if (interview.status === "cancelled" && validation.updates.status === "scheduled") {
      return sendValidationError(res, "Cancelled interviews cannot be rescheduled.");
    }

    Object.assign(interview, validation.updates);
    await interview.save();

    return res.status(200).json({
      success: true,
      message: "Interview updated successfully.",
      interview,
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An active interview is already scheduled for this application.",
      });
    }
    return sendDatabaseError(res, error);
  }
}

export async function cancelInterview(req, res) {
  const { interviewId } = req.params;
  if (!isValidObjectId(interviewId)) {
    return sendValidationError(res, "Interview ID is invalid.");
  }

  try {
    const ownedInterview = await findInterviewForCompany(interviewId, req.user.id);
    if (!ownedInterview) {
      return res.status(404).json({
        success: false,
        message: "Interview not found.",
      });
    }

    const interview = await Interview.findOneAndUpdate(
      { _id: ownedInterview._id, company: req.user.id },
      { $set: { status: "cancelled" } },
      { new: true, runValidators: true },
    );
    if (!interview) {
      return res.status(404).json({
        success: false,
        message: "Interview not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Interview cancelled successfully.",
      interview,
    });
  } catch (error) {
    return sendDatabaseError(res, error);
  }
}