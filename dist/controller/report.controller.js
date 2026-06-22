var _a;
import { ReportService } from "../services/report.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getParam } from "../utils/params.js";
const scopeFromReq = (req) => ({
    userId: req.user.id,
    role: req.user.role,
});
export class ReportController {
}
_a = ReportController;
ReportController.inventory = asyncHandler(async (req, res) => {
    const { search, status, categoryId, departmentId } = req.query;
    const data = await ReportService.inventory({
        search: search,
        status: status,
        categoryId: categoryId,
        departmentId: departmentId,
    }, scopeFromReq(req));
    res.json(data);
});
ReportController.allocations = asyncHandler(async (req, res) => {
    const activeOnly = req.query.activeOnly !== "false";
    const data = await ReportService.allocations(activeOnly, scopeFromReq(req), req.query.userId);
    res.json(data);
});
ReportController.maintenance = asyncHandler(async (req, res) => {
    const data = await ReportService.maintenance(req.query.status, scopeFromReq(req), {
        userId: req.query.userId,
        assetId: req.query.assetId,
    });
    res.json(data);
});
ReportController.movements = asyncHandler(async (req, res) => {
    const data = await ReportService.movements({
        assetId: req.query.assetId,
        userId: req.query.userId,
    }, scopeFromReq(req));
    res.json(data);
});
ReportController.employeeReport = asyncHandler(async (req, res) => {
    const userId = getParam(req, "userId");
    const data = await ReportService.employeeReport(userId, scopeFromReq(req));
    res.json(data);
});
ReportController.assetReport = asyncHandler(async (req, res) => {
    const assetId = getParam(req, "assetId");
    const data = await ReportService.assetReport(assetId, scopeFromReq(req));
    res.json(data);
});
