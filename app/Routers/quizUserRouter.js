import express from 'express';
import { QuizUserController } from "../Controllers/quizUserController.js";

const router = express.Router();

// User routes - làm quiz
router.get("/take/:quizId", QuizUserController.getQuizForTaking);
router.post("/take/:quizId/start", QuizUserController.startAttempt);
router.post("/take/:quizId/:attemptId/submit", QuizUserController.submitAttempt);

// Routes - xem kết quả quiz
router.get("/results/:user_id", QuizUserController.getUserQuizResults);
router.get("/attempt/:attemptId", QuizUserController.getAttemptDetails);

export default router;