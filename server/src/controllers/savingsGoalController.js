
import { z } from "zod";
import ApiError from "../utils/ApiError.js";

import {
  getSavingsGoals,
  getSavingsGoalMovements,
  createSavingsGoal,
  updateSavingsGoal,
  addContribution,
  withdrawFromGoal,
  updateGoalStatus,
  deleteSavingsGoal,
} from "../services/savingsGoalService.js";

const uuidSchema = z.string().uuid();

const moneySchema = z.coerce
  .number()
  .positive()
  .finite()
  .max(999999999999.99)
  .refine(
    (value) =>
      Math.abs(value * 100 - Math.round(value * 100)) < 1e-7,
    "Amount can have at most two decimal places"
  );

const dateSchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value;
  }, "Enter a valid calendar date");

const createSchema = z.object({
  name: z.string().trim().min(2).max(100),
  targetAmount: moneySchema,
  deadline: dateSchema.nullable().optional(),
});

const updateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  targetAmount: moneySchema.optional(),
  deadline: dateSchema.nullable().optional(),
}).refine((data) => Object.keys(data).length > 0, {
  message: "Provide at least one field to update",
});

const amountSchema = z.object({
  amount: moneySchema,
});

const statusSchema = z.object({
  status: z.enum(["ACTIVE", "PAUSED"]),
});

const validateGoalId = (id) => {
  const result = uuidSchema.safeParse(id);

  if (!result.success) {
    throw new ApiError(400, "Invalid savings goal ID");
  }
};

export const listGoals = async (req, res) => {
  const goals = await getSavingsGoals(req.user.id);

  res.status(200).json({
    success: true,
    data: { goals },
  });
};

export const addGoal = async (req, res) => {
  const result = createSchema.safeParse(req.body);

  if (!result.success) {
    throw new ApiError(400, "Invalid savings goal details", result.error.issues);
  }

  const goal = await createSavingsGoal(req.user.id, result.data);

  res.status(201).json({
    success: true,
    message: "Savings goal created successfully",
    data: { goal },
  });
};

export const editGoal = async (req, res) => {
  validateGoalId(req.params.id);

  const result = updateSchema.safeParse(req.body);

  if (!result.success) {
    throw new ApiError(400, "Invalid savings goal details", result.error.issues);
  }

  const goal = await updateSavingsGoal(req.user.id, req.params.id, result.data);

  res.status(200).json({
    success: true,
    message: "Savings goal updated successfully",
    data: { goal },
  });
};

export const contributeToGoal = async (req, res) => {
  validateGoalId(req.params.id);

  const result = amountSchema.safeParse(req.body);

  if (!result.success) {
    throw new ApiError(400, "Enter a valid contribution amount", result.error.issues);
  }

  const goal = await addContribution(
    req.user.id,
    req.params.id,
    result.data.amount
  );

  res.status(200).json({
    success: true,
    message: "Money added to savings goal successfully",
    data: { goal },
  });
};

export const withdrawFromSavingsGoal = async (req, res) => {
  validateGoalId(req.params.id);

  const result = amountSchema.safeParse(req.body);

  if (!result.success) {
    throw new ApiError(400, "Enter a valid withdrawal amount", result.error.issues);
  }

  const goal = await withdrawFromGoal(
    req.user.id,
    req.params.id,
    result.data.amount
  );

  res.status(200).json({
    success: true,
    message: "Money withdrawn successfully",
    data: { goal },
  });
};

export const listGoalMovements = async (req, res) => {
  validateGoalId(req.params.id);

  const movements = await getSavingsGoalMovements(
    req.user.id,
    req.params.id
  );

  res.status(200).json({
    success: true,
    data: { movements },
  });
};

export const changeGoalStatus = async (req, res) => {
  validateGoalId(req.params.id);

  const result = statusSchema.safeParse(req.body);

  if (!result.success) {
    throw new ApiError(400, "Invalid savings goal status", result.error.issues);
  }

  const goal = await updateGoalStatus(
    req.user.id,
    req.params.id,
    result.data.status
  );

  res.status(200).json({
    success: true,
    message: "Savings goal status updated successfully",
    data: { goal },
  });
};

export const removeGoal = async (req, res) => {
  validateGoalId(req.params.id);

  await deleteSavingsGoal(req.user.id, req.params.id);

  res.status(200).json({
    success: true,
    message: "Savings goal deleted successfully",
  });
};
