import { Request, Response } from "express";
import { ReportService } from "../services/report.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getParam } from "../utils/params.js";

const scopeFromReq = (req: Request) => ({
  userId: req.user!.id,
  role: req.user!.role,
});

export class ReportController {
  static inventory = asyncHandler(async (req: Request, res: Response) => {
    const { search, status, categoryId, departmentId } = req.query;
    const data = await ReportService.inventory(
      {
        search: search as string,
        status: status as string,
        categoryId: categoryId as string,
        departmentId: departmentId as string,
      },
      scopeFromReq(req)
    );
    res.json(data);
  });

  static allocations = asyncHandler(async (req: Request, res: Response) => {
    const activeOnly = req.query.activeOnly !== "false";
    const data = await ReportService.allocations(
      activeOnly,
      scopeFromReq(req),
      req.query.userId as string
    );
    res.json(data);
  });

  static maintenance = asyncHandler(async (req: Request, res: Response) => {
    const data = await ReportService.maintenance(
      req.query.status as string,
      scopeFromReq(req),
      {
        userId: req.query.userId as string,
        assetId: req.query.assetId as string,
      }
    );
    res.json(data);
  });

  static movements = asyncHandler(async (req: Request, res: Response) => {
    const data = await ReportService.movements(
      {
        assetId: req.query.assetId as string,
        userId: req.query.userId as string,
      },
      scopeFromReq(req)
    );
    res.json(data);
  });

  static employeeReport = asyncHandler(async (req: Request, res: Response) => {
    const userId = getParam(req, "userId");
    const data = await ReportService.employeeReport(userId, scopeFromReq(req));
    res.json(data);
  });

  static assetReport = asyncHandler(async (req: Request, res: Response) => {
    const assetId = getParam(req, "assetId");
    const data = await ReportService.assetReport(assetId, scopeFromReq(req));
    res.json(data);
  });
}
