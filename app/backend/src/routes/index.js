import { Router } from "express";
import authRoutes from "./authRoutes.js";
import driveRoutes from "./driveRoutes.js";
import expensesRoutes from "./expensesRoutes.js";
import ledgerRoutes from "./ledgerRoutes.js";
import membersRoutes from "./membersRoutes.js";
import officersRoutes from "./officersRoutes.js";
import summaryRoutes from "./summaryRoutes.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

router.use("/auth", authRoutes);
router.use("/", summaryRoutes);
router.use("/", driveRoutes);
router.use("/", membersRoutes);
router.use("/", ledgerRoutes);
router.use("/", expensesRoutes);
router.use("/", officersRoutes);

export default router;
