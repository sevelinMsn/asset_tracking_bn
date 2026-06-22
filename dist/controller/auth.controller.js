var _a;
import { AuthService } from "../services/auth.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { logAudit } from "../utils/audit.js";
export class AuthController {
}
_a = AuthController;
AuthController.login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const result = await AuthService.login(email, password);
    res.json(result);
});
AuthController.me = asyncHandler(async (req, res) => {
    const user = await AuthService.getMe(req.user.id);
    res.json(user);
});
AuthController.updateProfile = asyncHandler(async (req, res) => {
    const user = await AuthService.updateProfile(req.user.id, req.body);
    await logAudit(req, "UPDATE", "User", user.id, "Updated profile");
    res.json(user);
});
