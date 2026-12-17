import { Router } from "express";
import * as driveController from "../controllers/driveController.js";
import { requireRole } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/collection-drives", driveController.listCollectionDrives);
router.post(
  "/collection-drives",
  requireRole("officer", "admin"),
  driveController.createCollectionDrive
);
router.put(
  "/collection-drives/:id",
  requireRole("officer", "admin"),
  driveController.updateCollectionDriveById
);
router.delete(
  "/collection-drives/:id",
  requireRole("officer", "admin"),
  driveController.deleteCollectionDrive
);

router.get("/collection-drive", driveController.getCollectionDrive);
router.put("/collection-drive", requireRole("officer", "admin"), driveController.updateCollectionDrive);

export default router;
