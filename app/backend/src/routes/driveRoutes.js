import { Router } from "express";
import * as driveController from "../controllers/driveController.js";
import { requireRole } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/collection-drive", driveController.getCollectionDrive);
router.put("/collection-drive", requireRole("officer", "admin"), driveController.updateCollectionDrive);

export default router;
