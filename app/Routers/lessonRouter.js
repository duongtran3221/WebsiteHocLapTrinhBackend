import express from "express";
import { LessonController } from "../Controllers/lessonController.js";

const router = express.Router();

router.post("/lesson/create", LessonController.create);
router.put("/lesson/update/:id", LessonController.update);
router.delete("/lesson/delete/:id", LessonController.delete);
router.get("/lesson/getById/:id", LessonController.getById);
router.get("/lesson/list", LessonController.getPaged);

export default router;
