import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import asyncHandler from "../utils/asyncHandler.js";

import {
  listBudgets,
  addBudget,
  editBudget,
  removeBudget,
} from "../controllers/budgetController.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/", asyncHandler(listBudgets));
router.post("/", asyncHandler(addBudget));
router.patch("/:id", asyncHandler(editBudget));
router.delete("/:id", asyncHandler(removeBudget));

export default router;
