import { Router } from "express";
import { generateInterviewPrepQuestions } from "../controllers/interviewPrepController.js";
import { protect } from "../middleware/authMiddleware.js";
import { interviewPrepRateLimit } from "../middleware/interviewPrepRateLimit.js";
import { authorize } from "../middleware/roleMiddleware.js";

const router = Router();

router.post(
  "/generate",
  protect,
  authorize("student"),
  interviewPrepRateLimit,
  generateInterviewPrepQuestions,
);

export default router;
