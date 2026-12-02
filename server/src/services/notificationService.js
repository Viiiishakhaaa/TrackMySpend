import prisma from "../config/prisma.js";
import {
  getBudgets,
  getMonthlyBudget,
} from "./budgetService.js";

const WARNING_THRESHOLD = 80;
const EXCEEDED_THRESHOLD = 100;

const getMonthKey = (value) => {
  if (typeof value === "string" && /^\d{4}-\d{2}$/.test(value)) {
    return value;
  }

  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid month for budget notifications");
  }

  // Use the transaction date's UTC calendar month.
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
};

const percentageUsed = (spent, limit) => {
  const amount = Number(limit || 0);

  if (amount <= 0) return 0;

  return (Number(spent || 0) / amount) * 100;
};

const createOnce = async ({ userId, title, message, type }) => {
  const existing = await prisma.notification.findFirst({
    where: {
      userId,
      title,
      type,
    },
    select: { id: true },
  });

  if (existing) return null;

  return prisma.notification.create({
    data: {
      userId,
      title,
      message,
      type,
    },
  });
};

const checkThresholds = async ({
  userId,
  month,
  budgetName,
  spent,
  limit,
}) => {
  const percentage = percentageUsed(spent, limit);
  const monthLabel = month;

  if (percentage >= EXCEEDED_THRESHOLD) {
    await createOnce({
      userId,
      title: `${budgetName} budget exceeded — ${monthLabel}`,
      message: `${budgetName} spending has reached ${percentage.toFixed(1)}% of its budget for ${monthLabel}.`,
      type: "BUDGET_EXCEEDED",
    });
    return;
  }

  if (percentage >= WARNING_THRESHOLD) {
    await createOnce({
      userId,
      title: `${budgetName} budget warning — ${monthLabel}`,
      message: `${budgetName} spending has reached ${percentage.toFixed(1)}% of its budget for ${monthLabel}.`,
      type: "BUDGET_WARNING",
    });
  }
};

/**
 * Checks category and overall monthly budgets for the given month.
 * The notification title includes the budget and month, so the same
 * threshold alert is only created once for that budget/month.
 */
export const checkBudgetNotifications = async (userId, monthValue = new Date()) => {
  const month = getMonthKey(monthValue);

  const [categoryResult, monthlyResult] = await Promise.all([
    getBudgets(userId, month),
    getMonthlyBudget(userId, month),
  ]);

  const categoryBudgets = Array.isArray(categoryResult?.budgets)
    ? categoryResult.budgets
    : [];

  for (const budget of categoryBudgets) {
    const categoryName = budget.category?.name || "Category";

    await checkThresholds({
      userId,
      month,
      budgetName: categoryName,
      spent: budget.spent,
      limit: budget.amount,
    });
  }

  const monthlyBudget = monthlyResult?.budget;

  if (monthlyBudget) {
    await checkThresholds({
      userId,
      month,
      budgetName: "Overall monthly",
      spent: monthlyResult.spent,
      limit: monthlyBudget.amount,
    });
  }
};

export const getNotifications = async (userId, { page = 1, limit = 20 } = {}) => {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));

  const where = { userId };

  const [notifications, total, unreadCount] = await prisma.$transaction([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (safePage - 1) * safeLimit,
      take: safeLimit,
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({
      where: {
        userId,
        isRead: false,
      },
    }),
  ]);

  return {
    notifications,
    unreadCount,
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
};

export const markNotificationRead = async (userId, notificationId) => {
  const result = await prisma.notification.updateMany({
    where: {
      id: notificationId,
      userId,
    },
    data: { isRead: true },
  });

  if (result.count === 0) {
    return null;
  }

  return prisma.notification.findFirst({
    where: {
      id: notificationId,
      userId,
    },
  });
};

export const markAllNotificationsRead = async (userId) => {
  const result = await prisma.notification.updateMany({
    where: {
      userId,
      isRead: false,
    },
    data: { isRead: true },
  });

  return { updatedCount: result.count };
};