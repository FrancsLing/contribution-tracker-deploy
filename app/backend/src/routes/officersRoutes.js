import { Router } from "express";
import * as officersController from "../controllers/officersController.js";
import { requireRole } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/officers/requests", requireRole("officer", "admin"), officersController.listRequests);
router.patch(
  "/officers/requests/:id",
  requireRole("officer", "admin"),
  officersController.decideRequest
);
router.post("/officers/verify", requireRole("officer", "admin"), officersController.verifyOfficer);

export default router;
