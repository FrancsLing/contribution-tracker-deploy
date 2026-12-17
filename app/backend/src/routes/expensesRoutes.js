import { Router } from "express";
import * as expensesController from "../controllers/expensesController.js";
import { requireRole } from "../middlewares/authMiddleware.js";
import { uploadSingleProof } from "../middlewares/uploadMiddleware.js";

const router = Router();

router.get("/expenses", expensesController.listExpenses);
router.post(
  "/expenses",
  requireRole("officer", "admin"),
  uploadSingleProof,
  expensesController.createExpense
);
router.delete("/expenses/:id", requireRole("officer", "admin"), expensesController.deleteExpense);

export default router;
