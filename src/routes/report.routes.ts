import { Router } from "express";
import { ReportController } from "../controller/report.controller.js";
import { authMiddleware } from "../middelware/auth.middleware.js";

const router = Router();

router.use(authMiddleware);

router.get("/inventory", ReportController.inventory);
router.get("/allocations", ReportController.allocations);
router.get("/maintenance", ReportController.maintenance);
router.get("/movements", ReportController.movements);
router.get("/employee/:userId", ReportController.employeeReport);
router.get("/asset/:assetId", ReportController.assetReport);

export default router;
