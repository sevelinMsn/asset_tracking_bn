import { Router } from "express";
import { DashboardController } from "../controller/dashboard.controller.js";
import { authMiddleware } from "../middelware/auth.middleware.js";

const router = Router();

router.use(authMiddleware);
router.get("/", DashboardController.getStats);

export default router;
