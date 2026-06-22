import { Router } from "express";
import { AllocationController } from "../controller/allocation.controller.js";
import { authMiddleware } from "../middelware/auth.middleware.js";

const router = Router();

router.use(authMiddleware);
router.get("/", AllocationController.getAll);

export default router;
