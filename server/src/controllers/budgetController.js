import { z } from "zod";
import ApiError from "../utils/ApiError.js";

import {
  getBudgets,
  createBudget,
  updateBudget,
  deleteBudget,
  getMonthlyBudget as fetchMonthlyBudget,
  saveMonthlyBudget as persistMonthlyBudget,
} from "../services/budgetService.js";

const monthSchema = z.string().regex(/^\d{4}-\d{2}$/);

const createBudgetSchema = z.object({
  categoryId: z.string().uuid(),
  amount: z.coerce.number().positive().finite(),
  month: monthSchema,
});

const updateBudgetSchema = z.object({
  amount: z.coerce.number().positive().finite(),
});

const monthlyBudgetSchema = z.object({
  month: monthSchema,
  amount: z.coerce.number().positive().finite(),
});

const idSchema = z.string().uuid();

const getCurrentMonth = () => {
  const now = new Date();
  const istNow = new Date(now.getTime() + 330 * 60 * 1000);

  const year = istNow.getUTCFullYear();
  const month = String(istNow.getUTCMonth() + 1).padStart(2, "0");

  return `${year}-${month}`;
};

// GET /api/budgets
// Fetch category-wise budgets for a month
export const listBudgets = async (req, res) => {
  const month = req.query.month || getCurrentMonth();

  if (typeof month !== "string") {
    throw new ApiError(400, "Invalid month");
  }

  const monthResult = monthSchema.safeParse(month);

  if (!monthResult.success) {
    throw new ApiError(400, "Invalid month");
  }

  const result = await getBudgets(req.user.id, monthResult.data);

  res.status(200).json({
    success: true,
    message: "Budgets fetched successfully",
    data: result,
  });
};

// POST /api/budgets
// Create a category-wise budget
export const addBudget = async (req, res) => {
  const result = createBudgetSchema.safeParse(req.body);

  if (!result.success) {
    throw new ApiError(
      400,
      "Invalid budget details",
      result.error.issues
    );
  }

  const budget = await createBudget(req.user.id, result.data);

  res.status(201).json({
    success: true,
    message: "Budget created successfully",
    data: { budget },
  });
};

// PATCH /api/budgets/:id
// Update a category-wise budget
export const editBudget = async (req, res) => {
  const idResult = idSchema.safeParse(req.params.id);

  if (!idResult.success) {
    throw new ApiError(400, "Invalid budget ID");
  }

  const bodyResult = updateBudgetSchema.safeParse(req.body);

  if (!bodyResult.success) {
    throw new ApiError(
      400,
      "Invalid budget details",
      bodyResult.error.issues
    );
  }

  const budget = await updateBudget(
    req.user.id,
    req.params.id,
    bodyResult.data.amount
  );

  res.status(200).json({
    success: true,
    message: "Budget updated successfully",
    data: { budget },
  });
};

// DELETE /api/budgets/:id
// Delete a category-wise budget
export const removeBudget = async (req, res) => {
  const idResult = idSchema.safeParse(req.params.id);

  if (!idResult.success) {
    throw new ApiError(400, "Invalid budget ID");
  }

  await deleteBudget(req.user.id, req.params.id);

  res.status(200).json({
    success: true,
    message: "Budget deleted successfully",
  });
};

// GET /api/budgets/monthly?month=YYYY-MM
// Fetch the overall monthly spending limit and spending summary
export const getMonthlyBudget = async (req, res) => {
  const month = req.query.month || getCurrentMonth();

  if (typeof month !== "string") {
    throw new ApiError(400, "Invalid month");
  }

  const monthResult = monthSchema.safeParse(month);

  if (!monthResult.success) {
    throw new ApiError(400, "Invalid month");
  }

  const result = await fetchMonthlyBudget(
    req.user.id,
    monthResult.data
  );

  res.status(200).json({
    success: true,
    message: "Monthly budget fetched successfully",
    data: result,
  });
};

// PUT /api/budgets/monthly
// Create or update the overall monthly spending limit
export const saveMonthlyBudget = async (req, res) => {
  const result = monthlyBudgetSchema.safeParse(req.body);

  if (!result.success) {
    throw new ApiError(
      400,
      "Invalid monthly budget details",
      result.error.issues
    );
  }

  const budget = await persistMonthlyBudget(
    req.user.id,
    result.data
  );

  res.status(200).json({
    success: true,
    message: "Monthly budget saved successfully",
    data: { budget },
  });
};