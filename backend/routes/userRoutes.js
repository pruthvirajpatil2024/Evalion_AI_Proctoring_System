import express from "express";
import {
  authUser,
  getUserProfile,
  logoutUser,
  registerUser,
  updateUserProfile,
  getStudents,
  verifySecurityAnswer,
  getSecurityQuestionByEmail,
  resetPasswordWithSecurityAnswer,
} from "../controllers/userController.js";
import { protect } from "../middleware/authMiddleware.js";
import { createExam, getExams } from "../controllers/examController.js";
const userRoutes = express.Router();
userRoutes.post("/", registerUser);
userRoutes.post("/auth", authUser);
userRoutes.post("/logout", logoutUser);
userRoutes.post("/register", registerUser);
userRoutes.get("/students", protect, getStudents);
// protecting profile route using auth middleware protect
userRoutes
  .route("/profile")
  .get(protect, getUserProfile)
  .put(protect, updateUserProfile);

userRoutes.post("/verify-security-answer", protect, verifySecurityAnswer);

// Forgot-password flow - public, no auth (the user isn't logged in yet)
userRoutes.get("/security-question", getSecurityQuestionByEmail);
userRoutes.post("/reset-password", resetPasswordWithSecurityAnswer);

export default userRoutes;
