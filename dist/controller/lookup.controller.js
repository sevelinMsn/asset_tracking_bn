var _a;
import { LookupService } from "../services/lookup.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getParam } from "../utils/params.js";
import { logAudit } from "../utils/audit.js";
export class LookupController {
}
_a = LookupController;
LookupController.getDepartments = asyncHandler(async (_req, res) => {
    res.json(await LookupService.getDepartments());
});
LookupController.createDepartment = asyncHandler(async (req, res) => {
    const dept = await LookupService.createDepartment(req.body);
    await logAudit(req, "CREATE", "Department", dept.id, `Created department ${dept.name}`);
    res.status(201).json(dept);
});
LookupController.updateDepartment = asyncHandler(async (req, res) => {
    const dept = await LookupService.updateDepartment(getParam(req, "id"), req.body);
    await logAudit(req, "UPDATE", "Department", dept.id, `Updated department ${dept.name}`);
    res.json(dept);
});
LookupController.deleteDepartment = asyncHandler(async (req, res) => {
    const id = getParam(req, "id");
    const result = await LookupService.deleteDepartment(id);
    await logAudit(req, "DELETE", "Department", id, "Deleted department");
    res.json(result);
});
LookupController.getCategories = asyncHandler(async (_req, res) => {
    res.json(await LookupService.getCategories());
});
LookupController.createCategory = asyncHandler(async (req, res) => {
    const category = await LookupService.createCategory(req.body);
    await logAudit(req, "CREATE", "Category", category.id, `Created category ${category.name}`);
    res.status(201).json(category);
});
LookupController.updateCategory = asyncHandler(async (req, res) => {
    const category = await LookupService.updateCategory(getParam(req, "id"), req.body);
    await logAudit(req, "UPDATE", "Category", category.id, `Updated category ${category.name}`);
    res.json(category);
});
LookupController.deleteCategory = asyncHandler(async (req, res) => {
    const id = getParam(req, "id");
    const result = await LookupService.deleteCategory(id);
    await logAudit(req, "DELETE", "Category", id, "Deleted category");
    res.json(result);
});
