import express from "express";
import UserLessonProgressController from "../Controllers/userLessonProgressController.js";

const router = express.Router();

// Lấy tiến độ học của user trong khóa học
router.get("/progress/:userId/:courseId", UserLessonProgressController.getUserProgress);

// Kiểm tra quyền truy cập lesson
router.get("/lesson-access/:userId/:lessonId", UserLessonProgressController.checkLessonAccess);

// Cập nhật tiến độ học
router.post("/progress/:userId/:lessonId", UserLessonProgressController.updateProgress);

// Lấy danh sách lessons với trạng thái truy cập
router.get("/lessons-access/:userId/:courseId", UserLessonProgressController.getLessonsWithAccess);

export default router;