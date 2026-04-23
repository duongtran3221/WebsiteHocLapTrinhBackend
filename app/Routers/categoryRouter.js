import express from "express";
import { CategoryController } from "../Controllers/categoryController.js";

const router = express.Router();

router.post("/category/create", CategoryController.create);
router.put("/category/update/:id", CategoryController.update);
router.delete("/category/delete/:id", CategoryController.delete);
router.get("/category/getById/:id", CategoryController.getById);
router.get("/category/search", CategoryController.searchPaged);

export default router;
