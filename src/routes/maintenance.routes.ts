import { Router } from "express";
import { MaintenanceController } from "../controller/maintenance.controller.js";
import { authMiddleware, adminOnly } from "../middelware/auth.middleware.js";

const router = Router();

router.use(authMiddleware);

router.get("/", MaintenanceController.getAll);
router.post("/", MaintenanceController.create);
router.patch("/:id/status", adminOnly, MaintenanceController.updateStatus);
router.patch("/:id", adminOnly, MaintenanceController.update);
router.delete("/:id", adminOnly, MaintenanceController.delete);

export default router;
