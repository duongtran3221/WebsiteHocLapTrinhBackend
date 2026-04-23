// Routes/adminRouter.js
import express from "express";
import { AdminController } from "../Controllers/adminController.js";

const router = express.Router();

router.get("/stats", AdminController.getDashboardStats);
router.get("/recent-enrollments", AdminController.getRecentEnrollments);
router.get("/top-courses", AdminController.getTopCourses);
router.get("/recent-comments", AdminController.getRecentComments);

// Quiz results management
router.get("/quiz-results", AdminController.getAllQuizResults);
router.get("/quiz-stats", AdminController.getQuizResultStats);

export default router;