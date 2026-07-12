import { Router } from "express";
import { MaintenanceController } from "../controller/maintenance.controller.js";
import { authMiddleware, adminOnly } from "../middelware/auth.middleware.js";
import { maintenanceUpload } from "../middelware/upload.middleware.js";

const router = Router();

router.use(authMiddleware);

router.get("/", MaintenanceController.getAll);
router.post("/", MaintenanceController.create);
router.get("/attachments/:attachmentId", MaintenanceController.downloadAttachment);
router.get("/:id/audit", MaintenanceController.getAuditTrail);
router.get("/:id", MaintenanceController.getById);
router.post("/:id/assign", adminOnly, MaintenanceController.assign);
router.post("/:id/handover", MaintenanceController.handover);
router.post("/:id/resolve", MaintenanceController.resolve);
router.post("/:id/admin-approve", adminOnly, MaintenanceController.adminApprove);
router.post("/:id/admin-reject", adminOnly, MaintenanceController.adminReject);
router.post("/:id/owner-confirm", MaintenanceController.ownerConfirm);
router.post("/:id/owner-reject", MaintenanceController.ownerReject);
router.post(
  "/:id/attachments",
  maintenanceUpload.array("files", 5),
  MaintenanceController.uploadAttachments
);
router.delete("/:id", adminOnly, MaintenanceController.delete);

export default router;
