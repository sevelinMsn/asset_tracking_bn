import { Router } from "express";
import { AssetController } from "../controller/asset.controller.js";
import { authMiddleware, adminOnly } from "../middelware/auth.middleware.js";

const router = Router();

router.use(authMiddleware);

router.get("/", AssetController.getAll);
router.get("/:id", AssetController.getById);

router.post("/", adminOnly, AssetController.create);
router.patch("/:id", adminOnly, AssetController.update);
router.delete("/:id", adminOnly, AssetController.delete);

router.post("/:id/assign", adminOnly, AssetController.assign);
router.post("/:id/return", adminOnly, AssetController.returnAsset);
router.post("/:id/transfer", AssetController.transfer);

export default router;
