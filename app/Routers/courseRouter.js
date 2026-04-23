import express from "express";
import { CourseController } from "../Controllers/courseController.js";

const router = express.Router();

router.post("/course/create", CourseController.create);
router.put("/course/update/:id", CourseController.update);
router.delete("/course/delete/:id", CourseController.delete);
router.get("/course/getById/:id", CourseController.getById);
router.get("/course/search", CourseController.searchPaged);
router.get("/course/paid", CourseController.getPaidCourses);
router.get("/course/free", CourseController.getFreeCourses);
router.get("/course/:id", CourseController.getCourseDetail);
router.get("/courses/simple", CourseController.getAllSimple);
router.get("/courses/:courseId/lessons", CourseController.getLessonsByCourse);
router.get("/lessons/simple", CourseController.getAllLessonsSimple);
export default router;
