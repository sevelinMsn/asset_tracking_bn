import { Router } from "express";
import { LookupController } from "../controller/lookup.controller.js";
import { authMiddleware, adminOnly } from "../middelware/auth.middleware.js";

const router = Router();

router.use(authMiddleware);

router.get("/departments", LookupController.getDepartments);
router.post("/departments", adminOnly, LookupController.createDepartment);
router.patch("/departments/:id", adminOnly, LookupController.updateDepartment);
router.delete("/departments/:id", adminOnly, LookupController.deleteDepartment);

router.get("/categories", LookupController.getCategories);
router.post("/categories", adminOnly, LookupController.createCategory);
router.patch("/categories/:id", adminOnly, LookupController.updateCategory);
router.delete("/categories/:id", adminOnly, LookupController.deleteCategory);

router.get("/locations", LookupController.getLocations);
router.post("/locations", adminOnly, LookupController.createLocation);
router.patch("/locations/:id", adminOnly, LookupController.updateLocation);
router.delete("/locations/:id", adminOnly, LookupController.deleteLocation);

export default router;
