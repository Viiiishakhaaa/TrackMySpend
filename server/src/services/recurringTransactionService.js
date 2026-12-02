import prisma from "../config/prisma.js";
import ApiError from "../utils/ApiError.js";
import { checkBudgetNotifications } from "./notificationService.js";

const toDateOnly = (value) => {
  if (value instanceof Date) {
    return new Date(
      Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate())
    );
  }

  if (typeof value === "string") {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

    if (match) {
      return new Date(
        Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
      );
    }
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new ApiError(400, "Invalid date");
  }

  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
};

const addOccurrence = (date, frequency) => {
  const next = new Date(date);

  switch (frequency) {
    case "DAILY":
      next.setUTCDate(next.getUTCDate() + 1);
      break;
    case "WEEKLY":
      next.setUTCDate(next.getUTCDate() + 7);
      break;
    case "MONTHLY": {
      const day = next.getUTCDate();
      next.setUTCDate(1);
      next.setUTCMonth(next.getUTCMonth() + 1);
      const lastDay = new Date(
        Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)
      ).getUTCDate();
      next.setUTCDate(Math.min(day, lastDay));
      break;
    }
    case "YEARLY": {
      const month = next.getUTCMonth();
      const day = next.getUTCDate();
      next.setUTCDate(1);
      next.setUTCFullYear(next.getUTCFullYear() + 1);
      next.setUTCMonth(month);
      const lastDay = new Date(
        Date.UTC(next.getUTCFullYear(), month + 1, 0)
      ).getUTCDate();
      next.setUTCDate(Math.min(day, lastDay));
      break;
    }
    default:
      throw new ApiError(400, "Invalid recurrence frequency");
  }

  return next;
};

const validateCategory = async (userId, categoryId, type) => {
  const category = await prisma.category.findFirst({
    where: {
      id: categoryId,
      userId,
      type,
    },
  });

  if (!category) {
    throw new ApiError(
      400,
      "Choose a category belonging to your account with the same transaction type"
    );
  }

  return category;
};

export const listRecurringTransactions = async (userId) => {
  return prisma.recurringTransaction.findMany({
    where: { userId },
    include: {
      category: {
        select: {
          id: true,
          name: true,
          icon: true,
          color: true,
          type: true,
        },
      },
    },
    orderBy: [{ isActive: "desc" }, { nextOccurrence: "asc" }],
  });
};

export const createRecurringTransaction = async (userId, data) => {
  await validateCategory(userId, data.categoryId, data.type);

  const startDate = toDateOnly(data.startDate);
  const endDate = data.endDate ? toDateOnly(data.endDate) : null;

  if (endDate && endDate < startDate) {
    throw new ApiError(400, "End date cannot be before start date");
  }

  return prisma.recurringTransaction.create({
    data: {
      userId,
      categoryId: data.categoryId,
      amount: data.amount,
      type: data.type,
      description: data.description || null,
      frequency: data.frequency,
      startDate,
      nextOccurrence: startDate,
      endDate,
      isActive: true,
    },
    include: {
      category: {
        select: {
          id: true,
          name: true,
          icon: true,
          color: true,
          type: true,
        },
      },
    },
  });
};

export const updateRecurringTransaction = async (userId, recurringId, data) => {
  const existing = await prisma.recurringTransaction.findFirst({
    where: {
      id: recurringId,
      userId,
    },
  });

  if (!existing) {
    throw new ApiError(404, "Recurring transaction not found");
  }

  const nextType = data.type ?? existing.type;
  const nextCategoryId = data.categoryId ?? existing.categoryId;

  if (data.categoryId !== undefined || data.type !== undefined) {
    await validateCategory(userId, nextCategoryId, nextType);
  }

  const startDate =
    data.startDate !== undefined
      ? toDateOnly(data.startDate)
      : existing.startDate;

  const endDate =
    data.endDate !== undefined
      ? data.endDate
        ? toDateOnly(data.endDate)
        : null
      : existing.endDate;

  if (endDate && endDate < startDate) {
    throw new ApiError(400, "End date cannot be before start date");
  }

  const scheduleChanged =
    data.startDate !== undefined || data.frequency !== undefined;

  return prisma.recurringTransaction.update({
    where: { id: recurringId },
    data: {
      ...(data.categoryId !== undefined && { categoryId: data.categoryId }),
      ...(data.amount !== undefined && { amount: data.amount }),
      ...(data.type !== undefined && { type: data.type }),
      ...(data.description !== undefined && {
        description: data.description || null,
      }),
      ...(data.frequency !== undefined && { frequency: data.frequency }),
      ...(data.startDate !== undefined && { startDate }),
      ...(data.endDate !== undefined && { endDate }),
      ...(data.isActive !== undefined && { isActive: data.isActive }),
      ...(scheduleChanged && { nextOccurrence: startDate }),
    },
    include: {
      category: {
        select: {
          id: true,
          name: true,
          icon: true,
          color: true,
          type: true,
        },
      },
    },
  });
};

export const deleteRecurringTransaction = async (userId, recurringId) => {
  const existing = await prisma.recurringTransaction.findFirst({
    where: {
      id: recurringId,
      userId,
    },
  });

  if (!existing) {
    throw new ApiError(404, "Recurring transaction not found");
  }

  // Keep generated transactions in history. Removing the rule only stops future generation.
  await prisma.recurringTransaction.update({
    where: { id: recurringId },
    data: { isActive: false },
  });

  return true;
};

export const processDueRecurringTransactions = async (userId) => {
  const today = toDateOnly(new Date());

  const rules = await prisma.recurringTransaction.findMany({
    where: {
      userId,
      isActive: true,
      nextOccurrence: { lte: today },
    },
    orderBy: { nextOccurrence: "asc" },
  });

  let createdCount = 0;

  for (const rule of rules) {
    let occurrence = toDateOnly(rule.nextOccurrence);
    let nextOccurrence = occurrence;
    let shouldDeactivate = false;

    while (occurrence <= today) {
      if (rule.endDate && occurrence > toDateOnly(rule.endDate)) {
        shouldDeactivate = true;
        break;
      }

      try {
        await prisma.transaction.create({
          data: {
            userId: rule.userId,
            categoryId: rule.categoryId,
            recurringRuleId: rule.id,
            recurringOccurrenceDate: occurrence,
            amount: rule.amount,
            type: rule.type,
            source: "MANUAL",
            description: rule.description,
            transactionDate: occurrence,
          },
        });

        createdCount += 1;

        if (rule.type === "EXPENSE") {
          await checkBudgetNotifications(userId, occurrence);
        }
      } catch (error) {
        // The unique recurringRuleId + recurringOccurrenceDate constraint
        // prevents duplicate generation if this endpoint is called again.
        if (error.code !== "P2002") {
          throw error;
        }
      }

      nextOccurrence = addOccurrence(occurrence, rule.frequency);
      occurrence = nextOccurrence;
    }

    const reachedEndDate =
      rule.endDate && nextOccurrence > toDateOnly(rule.endDate);

    await prisma.recurringTransaction.update({
      where: { id: rule.id },
      data: {
        nextOccurrence,
        ...(shouldDeactivate || reachedEndDate ? { isActive: false } : {}),
      },
    });
  }

  return { createdCount };
};