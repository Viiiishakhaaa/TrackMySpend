import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  getDashboard,
  getMonthlyComparisonData,
} from "../controllers/dashboardController.js";

const router = express.Router();

router.get("/", authMiddleware, asyncHandler(getDashboard));

router.get(
  "/monthly-comparison",
  authMiddleware,
  asyncHandler(getMonthlyComparisonData)
);

export default router;