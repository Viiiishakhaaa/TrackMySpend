import prisma from "../config/prisma.js";
import ApiError from "../utils/ApiError.js";
import { checkBudgetNotifications } from "./notificationService.js";

const parseDateFilter = (value, fieldName) => {
  if (!value) return null;

  // Date-only filters use UTC calendar boundaries so the whole selected
  // date is included, regardless of the server's local timezone.
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));

    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day
    ) {
      throw new ApiError(400, `Invalid ${fieldName}`);
    }

    return date;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new ApiError(400, `Invalid ${fieldName}`);
  }

  return date;
};

const parseEndDateExclusive = (value) => {
  const date = parseDateFilter(value, "end date");
  if (!date) return null;

  // For YYYY-MM-DD, include the entire date by stopping at the next
  // midnight (exclusive). For timestamps, preserve the exact instant.
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    date.setUTCDate(date.getUTCDate() + 1);
  }

  return date;
};

const validateCategory = async (categoryId, userId, type) => {
  if (!categoryId) return;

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
      "Invalid category or category does not match transaction type"
    );
  }
};

const checkExpenseBudgetNotifications = async (userId, transaction) => {
  if (transaction.type !== "EXPENSE") return;

  await checkBudgetNotifications(userId, transaction.transactionDate);
};

export const createTransaction = async (userId, data) => {
  await validateCategory(data.categoryId, userId, data.type);

  const transaction = await prisma.transaction.create({
    data: {
      userId,
      amount: data.amount,
      type: data.type,
      categoryId: data.categoryId || null,
      description: data.description || null,
      transactionDate: data.transactionDate || new Date(),
      source: "MANUAL",
    },
    include: {
      category: true,
    },
  });

  await checkExpenseBudgetNotifications(userId, transaction);

  return transaction;
};

export const getTransactions = async (userId, filters = {}) => {
  const page = Math.max(1, Number(filters.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(filters.limit) || 10));

  const where = { userId };

  if (filters.type) {
    where.type = filters.type;
  }

  if (filters.startDate || filters.endDate) {
    where.transactionDate = {};

    if (filters.startDate) {
      where.transactionDate.gte = parseDateFilter(
        filters.startDate,
        "start date"
      );
    }

    if (filters.endDate) {
      where.transactionDate.lt = parseEndDateExclusive(filters.endDate);
    }

    if (
      where.transactionDate.gte &&
      where.transactionDate.lt &&
      where.transactionDate.gte >= where.transactionDate.lt
    ) {
      throw new ApiError(400, "Start date must be on or before end date");
    }
  }

  const [transactions, total] = await prisma.$transaction([
    prisma.transaction.findMany({
      where,
      include: {
        category: true,
      },
      orderBy: {
        transactionDate: "desc",
      },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.transaction.count({ where }),
  ]);

  return {
    transactions,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getTransactionById = async (userId, transactionId) => {
  const transaction = await prisma.transaction.findFirst({
    where: {
      id: transactionId,
      userId,
    },
    include: {
      category: true,
    },
  });

  if (!transaction) {
    throw new ApiError(404, "Transaction not found");
  }

  return transaction;
};

export const updateTransaction = async (userId, transactionId, data) => {
  const existing = await getTransactionById(userId, transactionId);

  const updatedType = data.type || existing.type;
  const updatedCategoryId =
    data.categoryId === undefined ? existing.categoryId : data.categoryId;

  await validateCategory(updatedCategoryId, userId, updatedType);

  const transaction = await prisma.transaction.update({
    where: {
      id: transactionId,
    },
    data: {
      ...(data.amount !== undefined && { amount: data.amount }),
      ...(data.type !== undefined && { type: data.type }),
      ...(data.categoryId !== undefined && {
        categoryId: data.categoryId,
      }),
      ...(data.description !== undefined && {
        description: data.description,
      }),
      ...(data.transactionDate !== undefined && {
        transactionDate: data.transactionDate,
      }),
    },
    include: {
      category: true,
    },
  });

  await checkExpenseBudgetNotifications(userId, transaction);

  return transaction;
};

export const deleteTransaction = async (userId, transactionId) => {
  await getTransactionById(userId, transactionId);

  await prisma.transaction.delete({
    where: {
      id: transactionId,
    },
  });

  return true;
};