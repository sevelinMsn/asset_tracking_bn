var _a;
import { AuditService } from "../services/audit.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
export class AuditController {
}
_a = AuditController;
AuditController.getAll = asyncHandler(async (_req, res) => {
    const logs = await AuditService.getAll();
    res.json(logs);
});
