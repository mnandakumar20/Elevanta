import mongoose from "mongoose";
import Application from "../models/Application.js";
import Job from "../models/Job.js";

const JOB_TYPES = ["full-time", "part-time", "internship", "contract"];
const WORK_MODES = ["onsite", "hybrid", "remote"];
const JOB_STATUSES = ["draft", "active", "closed"];
const JOB_FIELDS = new Set([
  "title",
  "description",
  "location",
  "jobType",
  "workMode",
  "requiredSkills",
  "experience",
  "salary",
  "applicationDeadline",
  "status",
]);
const REQUIRED_JOB_FIELDS = ["title", "description", "location", "jobType", "workMode"];
const SORT_FIELDS = ["createdAt", "title", "applicationDeadline"];
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validateJobData(body, partial = false) {
  if (!isObject(body)) {
    return { error: "Request body must be an object." };
  }

  const fields = Object.keys(body);
  if (fields.some((field) => !JOB_FIELDS.has(field))) {
    return { error: "Request contains unsupported job fields." };
  }
  if (partial && fields.length === 0) {
    return { error: "At least one job field must be provided." };
  }
  if (!partial && REQUIRED_JOB_FIELDS.some((field) => !fields.includes(field))) {
    return { error: "Title, description, location, job type, and work mode are required." };
  }

  const data = {};
  for (const field of fields) {
    const value = body[field];

    if (["title", "description", "location"].includes(field)) {
      if (typeof value !== "string" || !value.trim()) {
        return { error: `${field} must be a non-empty string.` };
      }
      data[field] = value.trim();
      continue;
    }

    if (field === "jobType") {
      if (typeof value !== "string" || !JOB_TYPES.includes(value)) {
        return { error: "Job type is invalid." };
      }
      data.jobType = value;
      continue;
    }

    if (field === "workMode") {
      if (typeof value !== "string" || !WORK_MODES.includes(value)) {
        return { error: "Work mode is invalid." };
      }
      data.workMode = value;
      continue;
    }

    if (field === "requiredSkills") {
      if (
        !Array.isArray(value) ||
        value.some((skill) => typeof skill !== "string" || !skill.trim())
      ) {
        return { error: "Required skills must be an array of non-empty strings." };
      }
      data.requiredSkills = value.map((skill) => skill.trim());
      continue;
    }

    if (field === "experience") {
      if (typeof value !== "string") {
        return { error: "Experience must be a string." };
      }
      data.experience = value.trim();
      continue;
    }

    if (field === "salary") {
      if (value === null) {
        data.salary = null;
        continue;
      }
      if (!isObject(value) || Object.keys(value).some((key) => !["min", "max"].includes(key))) {
        return { error: "Salary must contain only min and max values." };
      }

      for (const key of Object.keys(value)) {
        if (typeof value[key] !== "number" || !Number.isFinite(value[key]) || value[key] < 0) {
          return { error: "Salary values must be non-negative numbers." };
        }
      }
      if (value.min != null && value.max != null && value.min > value.max) {
        return { error: "Minimum salary cannot exceed maximum salary." };
      }
      data.salary = value;
      continue;
    }

    if (field === "applicationDeadline") {
      if (value === null) {
        data.applicationDeadline = null;
        continue;
      }
      if (typeof value !== "string" || !value.trim()) {
        return { error: "Application deadline must be a valid date." };
      }
      const deadline = new Date(value);
      if (Number.isNaN(deadline.getTime())) {
        return { error: "Application deadline must be a valid date." };
      }
      data.applicationDeadline = deadline;
      continue;
    }

    if (field === "status") {
      if (typeof value !== "string" || !JOB_STATUSES.includes(value)) {
        return { error: "Job status is invalid." };
      }
      data.status = value;
    }
  }

  return { data };
}

function parseListOptions(query, filterFields = []) {
  const allowedFields = new Set([
    "page",
    "limit",
    "sortBy",
    "sortOrder",
    ...filterFields,
  ]);
  if (Object.keys(query).some((field) => !allowedFields.has(field))) {
    return { error: "Unsupported query parameter." };
  }

  for (const field of allowedFields) {
    if (query[field] !== undefined && typeof query[field] !== "string") {
      return { error: "Query parameters must have a single string value." };
    }
  }

  const pageText = query.page;
  const limitText = query.limit;
  if (
    (pageText !== undefined && !/^[1-9]\d*$/.test(pageText)) ||
    (limitText !== undefined && !/^[1-9]\d*$/.test(limitText))
  ) {
    return { error: "Page and limit must be positive integers." };
  }

  const page = pageText === undefined ? 1 : Number(pageText);
  const limit = limitText === undefined ? 10 : Number(limitText);
  if (
    !Number.isSafeInteger(page) ||
    !Number.isSafeInteger(limit) ||
    limit > 100 ||
    !Number.isSafeInteger((page - 1) * limit)
  ) {
    return { error: "Pagination values are outside the allowed range." };
  }

  const sortBy = query.sortBy === undefined ? "createdAt" : query.sortBy;
  const sortOrder = query.sortOrder === undefined ? "desc" : query.sortOrder;
  if (!SORT_FIELDS.includes(sortBy) || !["asc", "desc"].includes(sortOrder)) {
    return { error: "Sorting options are invalid." };
  }

  const filters = {};
  for (const field of filterFields) {
    if (query[field] !== undefined) {
      filters[field] = query[field].trim();
    }
  }

  return { page, limit, sortBy, sortOrder, filters };
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function sendValidationError(res, message) {
  return res.status(400).json({ success: false, message });
}

function sendDatabaseError(res, error) {
  if (
    error instanceof mongoose.Error.ValidationError ||
    error instanceof mongoose.Error.CastError
  ) {
    return sendValidationError(res, "Job data is invalid.");
  }

  return res.status(500).json({
    success: false,
    message: "Unable to complete the job request right now.",
  });
}

function isValidJobId(id) {
  return typeof id === "string" && OBJECT_ID_PATTERN.test(id);
}

export async function createJob(req, res) {
  const validation = validateJobData(req.body);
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
    const job = await Job.create({
      ...validation.data,
      company: req.user.id,
    });
    return res.status(201).json({
      success: true,
      message: "Job created successfully.",
      job,
    });
  } catch (error) {
    return sendDatabaseError(res, error);
  }
}

export async function getAllJobs(req, res) {
  const options = parseListOptions(req.query, [
    "keyword",
    "location",
    "jobType",
    "workMode",
  ]);
  if (options.error) {
    return sendValidationError(res, options.error);
  }

  const { page, limit, sortBy, sortOrder, filters } = options;
  if (
    filters.keyword?.length > 100 ||
    filters.location?.length > 100
  ) {
    return sendValidationError(res, "Keyword and location filters must be 100 characters or fewer.");
  }
  if (filters.jobType !== undefined && !JOB_TYPES.includes(filters.jobType)) {
    return sendValidationError(res, "Job type filter is invalid.");
  }
  if (filters.workMode !== undefined && !WORK_MODES.includes(filters.workMode)) {
    return sendValidationError(res, "Work mode filter is invalid.");
  }

  const query = { status: "active" };
  if (filters.keyword) {
    const keyword = new RegExp(escapeRegex(filters.keyword), "i");
    query.$or = [{ title: keyword }, { description: keyword }];
  }
  if (filters.location) {
    query.location = new RegExp(escapeRegex(filters.location), "i");
  }
  if (filters.jobType) query.jobType = filters.jobType;
  if (filters.workMode) query.workMode = filters.workMode;

  try {
    const [jobs, total] = await Promise.all([
      Job.find(query)
        .populate({ path: "company", select: "name" })
        .sort({ [sortBy]: sortOrder === "asc" ? 1 : -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Job.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      jobs,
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

export async function getJobById(req, res) {
  if (!isValidJobId(req.params.id)) {
    return sendValidationError(res, "Job ID is invalid.");
  }

  try {
    const job = await Job.findOne({ _id: req.params.id, status: "active" }).lean();
    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found.",
      });
    }

    return res.status(200).json({ success: true, job });
  } catch (error) {
    return sendDatabaseError(res, error);
  }
}

export async function getCompanyJobs(req, res) {
  const options = parseListOptions(req.query);
  if (options.error) {
    return sendValidationError(res, options.error);
  }

  const { page, limit, sortBy, sortOrder } = options;
  try {
    const [jobs, total] = await Promise.all([
      Job.find({ company: req.user.id })
        .sort({ [sortBy]: sortOrder === "asc" ? 1 : -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Job.countDocuments({ company: req.user.id }),
    ]);

    return res.status(200).json({
      success: true,
      jobs,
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

export async function getCompanyDashboardStats(req, res) {
  try {
    const jobs = await Job.find({ company: req.user.id }).select("_id").lean();
    const applicationFilter = { job: { $in: jobs.map((job) => job._id) } };
    const [applicants, submittedApplications, shortlistedApplications] = await Promise.all([
      Application.distinct("student", applicationFilter),
      Application.countDocuments({ ...applicationFilter, status: "applied" }),
      Application.countDocuments({ ...applicationFilter, status: "shortlisted" }),
    ]);

    return res.status(200).json({
      success: true,
      statistics: {
        jobsPosted: jobs.length,
        totalApplicants: applicants.length,
        submittedApplications,
        shortlistedApplications,
      },
    });
  } catch (error) {
    return sendDatabaseError(res, error);
  }
}

export async function updateJob(req, res) {
  if (!isValidJobId(req.params.id)) {
    return sendValidationError(res, "Job ID is invalid.");
  }

  const validation = validateJobData(req.body, true);
  if (validation.error) {
    return sendValidationError(res, validation.error);
  }

  try {
    const job = await Job.findOneAndUpdate(
      { _id: req.params.id, company: req.user.id },
      { $set: validation.data },
      { new: true, runValidators: true },
    );
    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Job updated successfully.",
      job,
    });
  } catch (error) {
    return sendDatabaseError(res, error);
  }
}

export async function deleteJob(req, res) {
  if (!isValidJobId(req.params.id)) {
    return sendValidationError(res, "Job ID is invalid.");
  }

  try {
    const job = await Job.findOneAndDelete({
      _id: req.params.id,
      company: req.user.id,
    });
    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Job deleted successfully.",
    });
  } catch (error) {
    return sendDatabaseError(res, error);
  }
}
