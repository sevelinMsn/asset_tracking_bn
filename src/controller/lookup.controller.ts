import { Request, Response } from "express";
import { LookupService } from "../services/lookup.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getParam } from "../utils/params.js";
import { logAudit } from "../utils/audit.js";

export class LookupController {
  static getDepartments = asyncHandler(async (_req: Request, res: Response) => {
    res.json(await LookupService.getDepartments());
  });

  static createDepartment = asyncHandler(async (req: Request, res: Response) => {
    const dept = await LookupService.createDepartment(req.body);
    await logAudit(req, "CREATE", "Department", dept.id, `Created department ${dept.name}`);
    res.status(201).json(dept);
  });

  static updateDepartment = asyncHandler(async (req: Request, res: Response) => {
    const dept = await LookupService.updateDepartment(getParam(req, "id"), req.body);
    await logAudit(req, "UPDATE", "Department", dept.id, `Updated department ${dept.name}`);
    res.json(dept);
  });

  static deleteDepartment = asyncHandler(async (req: Request, res: Response) => {
    const id = getParam(req, "id");
    const result = await LookupService.deleteDepartment(id);
    await logAudit(req, "DELETE", "Department", id, "Deleted department");
    res.json(result);
  });

  static getCategories = asyncHandler(async (_req: Request, res: Response) => {
    res.json(await LookupService.getCategories());
  });

  static createCategory = asyncHandler(async (req: Request, res: Response) => {
    const category = await LookupService.createCategory(req.body);
    await logAudit(req, "CREATE", "Category", category.id, `Created category ${category.name}`);
    res.status(201).json(category);
  });

  static updateCategory = asyncHandler(async (req: Request, res: Response) => {
    const category = await LookupService.updateCategory(getParam(req, "id"), req.body);
    await logAudit(req, "UPDATE", "Category", category.id, `Updated category ${category.name}`);
    res.json(category);
  });

  static deleteCategory = asyncHandler(async (req: Request, res: Response) => {
    const id = getParam(req, "id");
    const result = await LookupService.deleteCategory(id);
    await logAudit(req, "DELETE", "Category", id, "Deleted category");
    res.json(result);
  });

  static getLocations = asyncHandler(async (_req: Request, res: Response) => {
    res.json(await LookupService.getLocations());
  });

  static createLocation = asyncHandler(async (req: Request, res: Response) => {
    const location = await LookupService.createLocation(req.body);
    await logAudit(req, "CREATE", "Location", location.id, `Created location ${location.name}`);
    res.status(201).json(location);
  });

  static updateLocation = asyncHandler(async (req: Request, res: Response) => {
    const location = await LookupService.updateLocation(getParam(req, "id"), req.body);
    await logAudit(req, "UPDATE", "Location", location.id, `Updated location ${location.name}`);
    res.json(location);
  });

  static deleteLocation = asyncHandler(async (req: Request, res: Response) => {
    const id = getParam(req, "id");
    const result = await LookupService.deleteLocation(id);
    await logAudit(req, "DELETE", "Location", id, "Deleted location");
    res.json(result);
  });
}
