import express from "express";
import { SectionController } from "../Controllers/sectionController.js";

const router = express.Router();

router.post("/section/create", SectionController.create);
router.put("/section/update/:id", SectionController.update);
router.delete("/section/delete/:id", SectionController.delete);
router.get("/section/getById/:id", SectionController.getById);
router.get("/section/search", SectionController.searchPaged);

export default router;
