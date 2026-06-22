import { Request, Response } from "express";
import { AuditService } from "../services/audit.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export class AuditController {
  static getAll = asyncHandler(async (_req: Request, res: Response) => {
    const logs = await AuditService.getAll();
    res.json(logs);
  });
}
