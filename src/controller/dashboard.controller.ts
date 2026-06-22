import { Request, Response } from "express";
import { DashboardService } from "../services/dashboard.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export class DashboardController {
  static getStats = asyncHandler(async (req: Request, res: Response) => {
    const stats =
      req.user?.role === "ADMIN"
        ? await DashboardService.getAdminStats()
        : await DashboardService.getStaffStats(req.user!.id);
    res.json(stats);
  });
}
