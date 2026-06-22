import { Request, Response } from "express";
import { MaintenanceService } from "../services/maintenance.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getParam } from "../utils/params.js";
import { logAudit } from "../utils/audit.js";
import prisma from "../../prisma/index.js";

export class MaintenanceController {
  static create = asyncHandler(async (req: Request, res: Response) => {
    const assetBefore = await prisma.asset.findUnique({
      where: { id: req.body.assetId },
      select: { status: true },
    });

    const record = await MaintenanceService.create(
      req.body,
      req.user!.id,
      req.user!.role
    );

    await logAudit(req, "CREATE", "Maintenance", record.id, {
      description: `Reported: ${record.issue}`,
      fromStatus: assetBefore?.status,
      toStatus: "MAINTENANCE",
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

  static updateStatus = asyncHandler(async (req: Request, res: Response) => {
    const id = getParam(req, "id");
    const { status, cost } = req.body;

    const before = await prisma.maintenanceRecord.findUnique({
      where: { id },
      include: { asset: true },
    });

    const record = await MaintenanceService.updateStatus(id, status, req.user?.id, cost);

    await logAudit(req, "UPDATE", "Maintenance", id, {
      description: `Maintenance status changed`,
      fromStatus: before?.status,
      toStatus: status,
    });

    if (status === "COMPLETED" && before?.asset) {
      const activeAllocation = await prisma.assetAllocation.findFirst({
        where: { assetId: before.assetId, returnedDate: null },
      });
      const toAssetStatus = activeAllocation ? "ASSIGNED" : "AVAILABLE";

      if (before.asset.status !== toAssetStatus) {
        await logAudit(req, "UPDATE", "Asset", before.assetId, {
          description: "Asset status updated after maintenance completed",
          fromStatus: before.asset.status,
          toStatus: toAssetStatus,
        });
      }
    }

    res.json(record);
  });

  static update = asyncHandler(async (req: Request, res: Response) => {
    const id = getParam(req, "id");
    const before = await prisma.maintenanceRecord.findUnique({ where: { id } });
    const record = await MaintenanceService.update(id, req.body);

    await logAudit(req, "UPDATE", "Maintenance", id, {
      description: "Updated maintenance record",
      fromStatus: req.body.status && before ? before.status : undefined,
      toStatus: req.body.status,
    });

    res.json(record);
  });

  static delete = asyncHandler(async (req: Request, res: Response) => {
    const id = getParam(req, "id");
    const before = await prisma.maintenanceRecord.findUnique({
      where: { id },
      include: { asset: true },
    });

    const result = await MaintenanceService.delete(id, req.user?.id);

    await logAudit(req, "DELETE", "Maintenance", id, "Deleted maintenance record");

    if (before?.asset?.status === "MAINTENANCE") {
      const activeAllocation = await prisma.assetAllocation.findFirst({
        where: { assetId: before.assetId, returnedDate: null },
      });
      const toAssetStatus = activeAllocation ? "ASSIGNED" : "AVAILABLE";

      await logAudit(req, "UPDATE", "Asset", before.assetId, {
        description: "Asset status restored after maintenance deleted",
        fromStatus: "MAINTENANCE",
        toStatus: toAssetStatus,
      });
    }

    res.json(result);
  });
}
