var _a;
import { UserService } from "../services/user.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getParam } from "../utils/params.js";
import { logAudit } from "../utils/audit.js";
export class UserController {
}
_a = UserController;
UserController.getAll = asyncHandler(async (req, res) => {
    const users = await UserService.getAll(req.query.search);
    res.json(users);
});
UserController.create = asyncHandler(async (req, res) => {
    const user = await UserService.create(req.body);
    await logAudit(req, "CREATE", "User", user.id, `Created employee ${user.email}`);
    res.status(201).json(user);
});
UserController.update = asyncHandler(async (req, res) => {
    const id = getParam(req, "id");
    const user = await UserService.update(id, req.body);
    await logAudit(req, "UPDATE", "User", id, `Updated employee ${user.email}`);
    res.json(user);
});
UserController.delete = asyncHandler(async (req, res) => {
    const id = getParam(req, "id");
    const result = await UserService.delete(id, req.user?.id);
    await logAudit(req, "DELETE", "User", id, "Deleted employee");
    res.json(result);
});
