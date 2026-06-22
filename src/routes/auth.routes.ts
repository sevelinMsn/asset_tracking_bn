import { Router } from "express";
import { AuthController } from "../controller/auth.controller.js";
import { authMiddleware } from "../middelware/auth.middleware.js";

const router = Router();

router.post("/login", AuthController.login);
router.get("/me", authMiddleware, AuthController.me);
router.patch("/profile", authMiddleware, AuthController.updateProfile);

export default router;
