import { Request, Response } from "express";
import { AssetService } from "../services/asset.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getParam } from "../utils/params.js";
import { logAudit } from "../utils/audit.js";
import prisma from "../../prisma/index.js";

export class AssetController {
  static create = asyncHandler(async (req: Request, res: Response) => {
    const asset = await AssetService.create(req.body);
    await logAudit(req, "CREATE", "Asset", asset.id, {
      description: `Created asset ${asset.assetTag}`,
      toStatus: asset.status,
    });
    res.status(201).json(asset);
  });

  static getAll = asyncHandler(async (req: Request, res: Response) => {
    const { search, status, categoryId, departmentId } = req.query;
    const assignedToMe =
      req.user?.role === "STAFF" || req.query.assignedToMe === "true";
    const assets = await AssetService.getAll(
      {
        search: search as string,
        status: status as string,
        categoryId: categoryId as string,
        departmentId: departmentId as string,
        assignedToMe,
      },
      req.user?.id
    );
    res.json(assets);
  });

  static getById = asyncHandler(async (req: Request, res: Response) => {
    const asset = await AssetService.getById(getParam(req, "id"));
    res.json(asset);
  });

  static update = asyncHandler(async (req: Request, res: Response) => {
    const id = getParam(req, "id");
    const { asset, statusChange } = await AssetService.update(id, req.body, req.user?.id);
    await logAudit(req, "UPDATE", "Asset", id, {
      description: `Updated asset ${asset.assetTag}`,
      fromStatus: statusChange?.from,
      toStatus: statusChange?.to,
    });
    res.json(asset);
  });

  static delete = asyncHandler(async (req: Request, res: Response) => {
    const id = getParam(req, "id");
    const result = await AssetService.delete(id);
    await logAudit(req, "DELETE", "Asset", id, "Deleted asset");
    res.json(result);
  });

  static assign = asyncHandler(async (req: Request, res: Response) => {
    const id = getParam(req, "id");
    const { userId, notes } = req.body;
    const existing = await prisma.asset.findUnique({ where: { id }, select: { status: true } });
    const result = await AssetService.assign(id, userId, req.user!.id, notes);
    await logAudit(req, "ASSIGN", "Asset", id, {
      description: "Assigned asset to employee",
      fromStatus: existing?.status,
      toStatus: "ASSIGNED",
    });
    res.json(result);
  });

  static returnAsset = asyncHandler(async (req: Request, res: Response) => {
    const id = getParam(req, "id");
    const { notes } = req.body;
    const existing = await prisma.asset.findUnique({ where: { id }, select: { status: true } });
    const result = await AssetService.returnAsset(id, req.user!.id, notes);
    await logAudit(req, "RETURN", "Asset", id, {
      description: "Returned asset from employee",
      fromStatus: existing?.status,
      toStatus: "AVAILABLE",
    });
    res.json(result);
  });

  static transfer = asyncHandler(async (req: Request, res: Response) => {
    const id = getParam(req, "id");
    const { fromLocation, toLocation, notes } = req.body;
    const existing = await prisma.asset.findUnique({ where: { id }, select: { status: true } });
    const result = await AssetService.transfer(id, req.user!.id, fromLocation, toLocation, notes);
    await logAudit(req, "TRANSFER", "Asset", id, {
      description: `Moved from ${fromLocation} to ${toLocation}`,
      fromStatus: existing?.status,
      toStatus: existing?.status,
    });
    res.json(result);
  });
}
