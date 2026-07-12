import { Request, Response } from "express";
import path from "path";
import { MaintenanceService } from "../services/maintenance.service.js";
import { AuditService } from "../services/audit.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getParam } from "../utils/params.js";
import { logAudit } from "../utils/audit.js";
import { maintenanceUploadDir } from "../middelware/upload.middleware.js";

export class MaintenanceController {
  static create = asyncHandler(async (req: Request, res: Response) => {
    const record = await MaintenanceService.create(
      req.body,
      req.user!.id,
      req.user!.role
    );

    await logAudit(req, "MAINTENANCE_REPORTED", "Maintenance", record.id, {
      description: `Issue reported: ${record.issue}`,
      toStatus: "REPORTED",
    });

    res.status(201).json(record);
  });

  static getAll = asyncHandler(async (req: Request, res: Response) => {
    const records = await MaintenanceService.getAll(
      { status: req.query.status as string },
      { userId: req.user!.id, role: req.user!.role }
    );
    res.json(records);
  });

  static getById = asyncHandler(async (req: Request, res: Response) => {
    const id = getParam(req, "id");
    const record = await MaintenanceService.getById(id, {
      userId: req.user!.id,
      role: req.user!.role,
    });
    res.json(record);
  });

  static getAuditTrail = asyncHandler(async (req: Request, res: Response) => {
    const id = getParam(req, "id");
    await MaintenanceService.getById(id, {
      userId: req.user!.id,
      role: req.user!.role,
    });
    const logs = await AuditService.getByEntity("Maintenance", id);
    res.json(logs);
  });

  static assign = asyncHandler(async (req: Request, res: Response) => {
    const id = getParam(req, "id");
    const record = await MaintenanceService.assign(
      id,
      req.user!.id,
      req.user!.role,
      req.body
    );

    await logAudit(req, "MAINTENANCE_ASSIGNED", "Maintenance", id, {
      description: `Assigned to ${record.assignedTo?.firstName} ${record.assignedTo?.lastName} as ${req.body.repairRoleType}`,
      fromStatus: "REPORTED",
      toStatus: "ASSIGNED",
    });

    res.json(record);
  });

  static handover = asyncHandler(async (req: Request, res: Response) => {
    const id = getParam(req, "id");
    const record = await MaintenanceService.handover(
      id,
      req.user!.id,
      req.user!.role,
      req.body
    );

    await logAudit(req, "MAINTENANCE_HANDOVER", "Maintenance", id, {
      description: "Asset handed over for repair and receipt acknowledged",
      fromStatus: "ASSIGNED",
      toStatus: "IN_REPAIR",
    });

    await logAudit(req, "UPDATE", "Asset", record.assetId, {
      description: "Asset status changed to maintenance after handover",
      toStatus: "MAINTENANCE",
    });

    res.json(record);
  });

  static resolve = asyncHandler(async (req: Request, res: Response) => {
    const id = getParam(req, "id");
    const record = await MaintenanceService.resolve(
      id,
      req.user!.id,
      req.user!.role,
      req.body
    );

    await logAudit(req, "MAINTENANCE_RESOLVED", "Maintenance", id, {
      description: req.body.repairNotes || "Repair marked as resolved",
      fromStatus: "IN_REPAIR",
      toStatus: "RESOLVED",
    });

    res.json(record);
  });

  static adminApprove = asyncHandler(async (req: Request, res: Response) => {
    const id = getParam(req, "id");
    const record = await MaintenanceService.adminApprove(
      id,
      req.user!.id,
      req.user!.role
    );

    await logAudit(req, "MAINTENANCE_ADMIN_APPROVED", "Maintenance", id, {
      description: "Administrator approved maintenance completion",
      fromStatus: "RESOLVED",
      toStatus: "PENDING_OWNER_CONFIRMATION",
    });

    res.json(record);
  });

  static adminReject = asyncHandler(async (req: Request, res: Response) => {
    const id = getParam(req, "id");
    const record = await MaintenanceService.adminReject(
      id,
      req.user!.id,
      req.user!.role,
      req.body
    );

    await logAudit(req, "MAINTENANCE_ADMIN_REJECTED", "Maintenance", id, {
      description: req.body.reason,
      fromStatus: "RESOLVED",
      toStatus: "IN_REPAIR",
    });

    res.json(record);
  });

  static ownerConfirm = asyncHandler(async (req: Request, res: Response) => {
    const id = getParam(req, "id");
    const record = await MaintenanceService.ownerConfirm(
      id,
      req.user!.id,
      req.user!.role
    );

    await logAudit(req, "MAINTENANCE_OWNER_ACCEPTED", "Maintenance", id, {
      description: "Asset owner confirmed receipt and accepted repair",
      fromStatus: "PENDING_OWNER_CONFIRMATION",
      toStatus: "COMPLETED",
    });

    await logAudit(req, "UPDATE", "Asset", record.assetId, {
      description: "Asset status restored after maintenance closure",
      fromStatus: "MAINTENANCE",
      toStatus: record.asset?.status,
    });

    res.json(record);
  });

  static ownerReject = asyncHandler(async (req: Request, res: Response) => {
    const id = getParam(req, "id");
    const record = await MaintenanceService.ownerReject(
      id,
      req.user!.id,
      req.user!.role,
      req.body
    );

    await logAudit(req, "MAINTENANCE_OWNER_REJECTED", "Maintenance", id, {
      description: req.body.reason,
      fromStatus: "PENDING_OWNER_CONFIRMATION",
      toStatus: "IN_REPAIR",
    });

    res.json(record);
  });

  static uploadAttachments = asyncHandler(async (req: Request, res: Response) => {
    const id = getParam(req, "id");
    const files = (req.files as Express.Multer.File[]) ?? [];
    const record = await MaintenanceService.addAttachments(
      id,
      req.user!.id,
      req.user!.role,
      files
    );

    await logAudit(req, "MAINTENANCE_ATTACHMENT_ADDED", "Maintenance", id, {
      description: `${files.length} attachment(s) uploaded`,
    });

    res.status(201).json(record);
  });

  static downloadAttachment = asyncHandler(async (req: Request, res: Response) => {
    const attachmentId = getParam(req, "attachmentId");
    const attachment = await MaintenanceService.getAttachment(attachmentId);

    await MaintenanceService.getById(attachment.maintenanceId, {
      userId: req.user!.id,
      role: req.user!.role,
    });

    res.sendFile(path.join(maintenanceUploadDir, attachment.fileName));
  });

  static delete = asyncHandler(async (req: Request, res: Response) => {
    const id = getParam(req, "id");
    const before = await MaintenanceService.getById(id, {
      userId: req.user!.id,
      role: req.user!.role,
    });

    const result = await MaintenanceService.delete(id, req.user?.id);

    await logAudit(req, "DELETE", "Maintenance", id, "Deleted maintenance record");

    if (before.asset?.status === "MAINTENANCE") {
      await logAudit(req, "UPDATE", "Asset", before.assetId, {
        description: "Asset status restored after maintenance deleted",
        fromStatus: "MAINTENANCE",
      });
    }

    res.json(result);
  });
}
