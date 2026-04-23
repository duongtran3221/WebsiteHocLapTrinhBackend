import express from "express";
import { CommentController } from "../Controllers/commentController.js";

const router = express.Router();

router.get("/search", CommentController.searchPaged);
router.get("/stats", CommentController.getStats);
router.get("/getById/:id", CommentController.getById);
router.post("/create", CommentController.create);
router.put("/update/:id", CommentController.update);
router.delete("/delete/:id", CommentController.delete);
router.delete("/delete-multiple", CommentController.deleteMultiple);
router.get("/by-course/:courseId", CommentController.getByCourseId);

export default router;