var _a;
import { DashboardService } from "../services/dashboard.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
export class DashboardController {
}
_a = DashboardController;
DashboardController.getStats = asyncHandler(async (req, res) => {
    const stats = req.user?.role === "ADMIN"
        ? await DashboardService.getAdminStats()
        : await DashboardService.getStaffStats(req.user.id);
    res.json(stats);
});
