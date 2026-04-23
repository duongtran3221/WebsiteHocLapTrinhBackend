import express from "express";
import { EnrollmentController } from "../Controllers/enrollmentController.js";

const router = express.Router();

router.get("/check", EnrollmentController.checkEnrollment);
router.post("/free", EnrollmentController.enrollFree);
router.get("/my-courses/:userId", EnrollmentController.getEnrolledCourses);
router.get("/courses", EnrollmentController.getCoursesWithStats);
router.get("/courses/:courseId/enrollments", EnrollmentController.getEnrollmentsByCourse);
router.put("/:id", EnrollmentController.updateEnrollmentProgress);
export default router;
