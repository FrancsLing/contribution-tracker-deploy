import { Router } from "express";
import * as membersController from "../controllers/membersController.js";
import { requireRole } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/members", membersController.listMembers);
router.post("/members", requireRole("officer", "admin"), membersController.createMember);

export default router;
