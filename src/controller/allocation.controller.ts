import { Request, Response } from "express";
import { AllocationService } from "../services/allocation.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export class AllocationController {
  static getAll = asyncHandler(async (req: Request, res: Response) => {
    const activeOnly = req.query.active === "true" ? true : req.query.active === "false" ? false : undefined;
    const allocations = await AllocationService.getAll(activeOnly, {
      userId: req.user!.id,
      role: req.user!.role,
    });
    res.json(allocations);
  });
}
