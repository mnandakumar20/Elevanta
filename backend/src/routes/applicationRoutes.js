import { Router } from "express";
import {
  applyForJob,
  getApplicantsForCompanyJob,
  getMyApplications,
  updateApplicationStatus,
} from "../controllers/applicationController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorize } from "../middleware/roleMiddleware.js";

const applicationRoutes = Router();

applicationRoutes.post("/jobs/:jobId", protect, authorize("student"), applyForJob);
applicationRoutes.get("/me", protect, authorize("student"), getMyApplications);
applicationRoutes.get(
  "/jobs/:jobId/applicants",
  protect,
  authorize("company"),
  getApplicantsForCompanyJob,
);
applicationRoutes.patch(
  "/:applicationId/status",
  protect,
  authorize("company"),
  updateApplicationStatus,
);

export default applicationRoutes;
