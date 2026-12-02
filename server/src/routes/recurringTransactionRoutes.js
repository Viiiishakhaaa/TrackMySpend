import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import asyncHandler from "../utils/asyncHandler.js";

import {
  listRecurring,
  addRecurring,
  editRecurring,
  removeRecurring,
  processDueRecurring,
} from "../controllers/recurringTransactionController.js";

const router = express.Router();

router.use(authMiddleware);

router.post("/process-due", asyncHandler(processDueRecurring));

router.route("/")
  .get(asyncHandler(listRecurring))
  .post(asyncHandler(addRecurring));

router.route("/:id")
  .patch(asyncHandler(editRecurring))
  .delete(asyncHandler(removeRecurring));

export default router;