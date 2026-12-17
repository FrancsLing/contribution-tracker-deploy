import { Router } from "express";
import * as membersController from "../controllers/membersController.js";
import { requireRole } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/members", membersController.listMembers);
router.post("/members", requireRole("officer", "admin"), membersController.createMember);
router.delete("/members/:id", requireRole("officer", "admin"), membersController.deleteMember);

export default router;
