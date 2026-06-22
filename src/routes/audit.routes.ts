import { Router } from "express";
import { AuditController } from "../controller/audit.controller.js";
import { authMiddleware, adminOnly } from "../middelware/auth.middleware.js";

const router = Router();

router.use(authMiddleware, adminOnly);
router.get("/", AuditController.getAll);

export default router;
