import { Router } from "express";
import { UserController } from "../controller/user.controller.js";
import { authMiddleware, adminOnly } from "../middelware/auth.middleware.js";

const router = Router();

router.use(authMiddleware);

router.get("/", UserController.getAll);
router.post("/", adminOnly, UserController.create);
router.patch("/:id", adminOnly, UserController.update);
router.delete("/:id", adminOnly, UserController.delete);

export default router;
