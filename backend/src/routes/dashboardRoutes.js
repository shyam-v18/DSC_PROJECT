import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";
import {
  getStudentDashboard,
  getTeacherDashboard,
  getAdminDashboard,
} from "../controllers/dashboardController.js";

const router = express.Router();

router.get("/student/dashboard", protect, allowRoles("student"), getStudentDashboard);
router.get("/teacher/dashboard", protect, allowRoles("teacher"), getTeacherDashboard);
router.get("/admin/dashboard", protect, allowRoles("admin"), getAdminDashboard);

export default router;