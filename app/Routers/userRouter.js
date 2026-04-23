import express from "express";
import { UserController } from "../Controllers/userController.js";

const router = express.Router();

router.post("/user/create", UserController.create);
router.put("/user/update/:id", UserController.update);
router.delete("/user/delete/:id", UserController.delete);
router.get("/user/getById/:id", UserController.getById);
router.get("/user/search", UserController.searchPaged);
router.post("/user/login", UserController.login);

export default router;
