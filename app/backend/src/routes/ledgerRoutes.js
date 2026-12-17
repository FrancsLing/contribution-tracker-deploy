import { Router } from "express";
import * as ledgerController from "../controllers/ledgerController.js";
import { requireRole } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/ledger", ledgerController.listLedger);
router.post("/contributions", requireRole("officer", "admin"), ledgerController.createContribution);
router.delete(
  "/contributions/:id",
  requireRole("officer", "admin"),
  ledgerController.deleteContribution
);

export default router;
