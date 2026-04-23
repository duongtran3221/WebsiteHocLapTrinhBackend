import express from "express";
import { RolesController } from "../Controllers/roleController.js";


const router = express.Router();


router.post("/role/create/", RolesController.create);           
router.put("/role/update/:id", RolesController.update);         
router.delete("/role/delete/:id", RolesController.delete);      
router.get("/role/getById/:id", RolesController.getById);        
router.get("/role/search", RolesController.searchPaged);       

export default router;
