import { z } from "zod";
import ApiError from "../utils/ApiError.js";

import {
  listRecurringTransactions,
  createRecurringTransaction,
  updateRecurringTransaction,
  deleteRecurringTransaction,
  processDueRecurringTransactions,
} from "../services/recurringTransactionService.js";

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format");

const createSchema = z.object({
  categoryId: z.string().uuid(),
  amount: z.coerce.number().positive().finite(),
  type: z.enum(["INCOME", "EXPENSE"]),
  description: z.string().trim().max(500).nullable().optional(),
  frequency: z.enum(["DAILY", "WEEKLY", "MONTHLY", "YEARLY"]),
  startDate: dateSchema,
  endDate: dateSchema.nullable().optional(),
});

const updateSchema = z.object({
  categoryId: z.string().uuid().optional(),
  amount: z.coerce.number().positive().finite().optional(),
  type: z.enum(["INCOME", "EXPENSE"]).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  frequency: z.enum(["DAILY", "WEEKLY", "MONTHLY", "YEARLY"]).optional(),
  startDate: dateSchema.optional(),
  endDate: dateSchema.nullable().optional(),
  isActive: z.boolean().optional(),
}).refine((data) => Object.keys(data).length > 0, {
  message: "Provide at least one field to update",
});

export const listRecurring = async (req, res) => {
  const recurringTransactions = await listRecurringTransactions(req.user.id);

  res.status(200).json({
    success: true,
    data: { recurringTransactions },
  });
};

export const addRecurring = async (req, res) => {
  const result = createSchema.safeParse(req.body);

  if (!result.success) {
    throw new ApiError(400, "Invalid recurring transaction details", result.error.issues);
  }

  const recurringTransaction = await createRecurringTransaction(
    req.user.id,
    result.data
  );

  res.status(201).json({
    success: true,
    message: "Recurring transaction created successfully",
    data: { recurringTransaction },
  });
};

export const editRecurring = async (req, res) => {
  const result = updateSchema.safeParse(req.body);

  if (!result.success) {
    throw new ApiError(400, "Invalid recurring transaction details", result.error.issues);
  }

  const recurringTransaction = await updateRecurringTransaction(
    req.user.id,
    req.params.id,
    result.data
  );

  res.status(200).json({
    success: true,
    message: "Recurring transaction updated successfully",
    data: { recurringTransaction },
  });
};

export const removeRecurring = async (req, res) => {
  await deleteRecurringTransaction(req.user.id, req.params.id);

  res.status(200).json({
    success: true,
    message: "Recurring transaction paused",
  });
};

export const processDueRecurring = async (req, res) => {
  const result = await processDueRecurringTransactions(req.user.id);

  res.status(200).json({
    success: true,
    message: "Due recurring transactions processed",
    data: result,
  });
};