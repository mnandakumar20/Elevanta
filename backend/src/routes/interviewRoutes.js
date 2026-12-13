import { Router } from "express";
import {
  cancelInterview,
  getCompanyInterviews,
  getMyInterviews,
  scheduleInterview,
  updateInterview,
} from "../controllers/interviewController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorize } from "../middleware/roleMiddleware.js";

const interviewRoutes = Router();

interviewRoutes.post("/", protect, authorize("company"), scheduleInterview);
interviewRoutes.get("/company", protect, authorize("company"), getCompanyInterviews);
interviewRoutes.get("/me", protect, authorize("student"), getMyInterviews);
interviewRoutes.patch("/:interviewId", protect, authorize("company"), updateInterview);
interviewRoutes.patch(
  "/:interviewId/cancel",
  protect,
  authorize("company"),
  cancelInterview,
);

export default interviewRoutes;
