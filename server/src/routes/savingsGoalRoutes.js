import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import asyncHandler from "../utils/asyncHandler.js";

import {
  listGoals,
  addGoal,
  editGoal,
  contributeToGoal,
  withdrawFromSavingsGoal,
  listGoalMovements,
  changeGoalStatus,
  removeGoal,
} from "../controllers/savingsGoalController.js";

const router = express.Router();

router.use(authMiddleware);

router.route("/")
  .get(asyncHandler(listGoals))
  .post(asyncHandler(addGoal));

router.route("/:id")
  .patch(asyncHandler(editGoal))
  .delete(asyncHandler(removeGoal));

router.get(
  "/:id/movements",
  asyncHandler(listGoalMovements)
);

router.post(
  "/:id/contributions",
  asyncHandler(contributeToGoal)
);

router.post(
  "/:id/withdrawals",
  asyncHandler(withdrawFromSavingsGoal)
);

router.patch(
  "/:id/status",
  asyncHandler(changeGoalStatus)
);

export default router;