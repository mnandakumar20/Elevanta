import { Router } from "express";
import {
  createJob,
  deleteJob,
  getAllJobs,
  getCompanyDashboardStats,
  getCompanyJobs,
  getJobById,
  updateJob,
} from "../controllers/jobController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorize } from "../middleware/roleMiddleware.js";

const jobRoutes = Router();

jobRoutes.post("/", protect, authorize("company"), createJob);
jobRoutes.get("/", getAllJobs);
jobRoutes.get("/company/my-jobs", protect, authorize("company"), getCompanyJobs);
jobRoutes.get(
  "/company/dashboard-stats",
  protect,
  authorize("company"),
  getCompanyDashboardStats,
);
jobRoutes.get("/:id", getJobById);
jobRoutes.put("/:id", protect, authorize("company"), updateJob);
jobRoutes.delete("/:id", protect, authorize("company"), deleteJob);

export default jobRoutes;
