import { Router } from "express";
import { getMe, login, register } from "../controllers/authController.js";
import {
  getStudentProfile,
  updateStudentProfile,
} from "../controllers/studentProfileController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorize } from "../middleware/roleMiddleware.js";

const authRoutes = Router();

authRoutes.post("/register", register);
authRoutes.post("/login", login);
authRoutes.get("/me", protect, getMe);
authRoutes.get("/profile", protect, authorize("student"), getStudentProfile);
authRoutes.put("/profile", protect, authorize("student"), updateStudentProfile);

export default authRoutes;
