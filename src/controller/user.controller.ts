import { Request, Response } from "express";
import { UserService } from "../services/user.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getParam } from "../utils/params.js";
import { logAudit } from "../utils/audit.js";

export class UserController {
  static getAll = asyncHandler(async (req: Request, res: Response) => {
    const users = await UserService.getAll(req.query.search as string);
    res.json(users);
  });

  static create = asyncHandler(async (req: Request, res: Response) => {
    const user = await UserService.create(req.body);
    await logAudit(req, "CREATE", "User", user.id, `Created employee ${user.email}`);
    res.status(201).json(user);
  });

  static update = asyncHandler(async (req: Request, res: Response) => {
    const id = getParam(req, "id");
    const user = await UserService.update(id, req.body);
    await logAudit(req, "UPDATE", "User", id, `Updated employee ${user.email}`);
    res.json(user);
  });

  static delete = asyncHandler(async (req: Request, res: Response) => {
    const id = getParam(req, "id");
    const result = await UserService.delete(id, req.user?.id);
    await logAudit(req, "DELETE", "User", id, "Deleted employee");
    res.json(result);
  });
}
