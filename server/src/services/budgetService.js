import prisma from "../config/prisma.js";
import ApiError from "../utils/ApiError.js";

// Use Indian calendar month boundaries for budget calculations.
const IST_OFFSET_MINUTES = 330;

const getMonthPeriod = (month) => {
  if (typeof month !== "string" || !/^\d{4}-\d{2}$/.test(month)) {
    throw new ApiError(400, "Month must be in YYYY-MM format");
  }

  const [year, monthNumber] = month.split("-").map(Number);

  if (monthNumber < 1 || monthNumber > 12) {
    throw new ApiError(400, "Invalid month");
  }

  // Date-only values for Budget and MonthlyBudget models.
  const startDate = new Date(Date.UTC(year, monthNumber - 1, 1));
  const endDate = new Date(Date.UTC(year, monthNumber, 0));

  // Indian calendar month boundaries converted to UTC timestamps.
  const offset = IST_OFFSET_MINUTES * 60 * 1000;

  const transactionStart = new Date(
    Date.UTC(year, monthNumber - 1, 1) - offset
  );

  const transactionEnd = new Date(
    Date.UTC(year, monthNumber, 1) - offset
  );

  return {
    startDate,
    endDate,
    transactionStart,
    transactionEnd,
  };
};

const getMonthFromDate = (date) => {
  const value = new Date(date);

  return `${value.getUTCFullYear()}-${String(
    value.getUTCMonth() + 1
  ).padStart(2, "0")}`;
};

const checkBudgetNotificationsForMonth = async (userId, month) => {
  // Dynamic import avoids a static circular dependency:
  // notificationService imports budgetService to calculate spending.
  const { checkBudgetNotifications } = await import("./notificationService.js");
  await checkBudgetNotifications(userId, month);
};

// ---------------- CATEGORY-WISE BUDGETS ----------------

export const getBudgets = async (userId, month) => {
  const period = getMonthPeriod(month);

  const [budgets, spending] = await Promise.all([
    prisma.budget.findMany({
      where: {
        userId,
        startDate: period.startDate,
      },
      include: {
        category: true,
      },
      orderBy: {
        createdAt: "asc",
      },
    }),

    prisma.transaction.groupBy({
      by: ["categoryId"],
      where: {
        userId,
        type: "EXPENSE",
        categoryId: {
          not: null,
        },
        transactionDate: {
          gte: period.transactionStart,
          lt: period.transactionEnd,
        },
      },
      _sum: {
        amount: true,
      },
    }),
  ]);

  const spendingMap = new Map();

  for (const item of spending) {
    if (item.categoryId) {
      spendingMap.set(item.categoryId, Number(item._sum.amount || 0));
    }
  }

  const formattedBudgets = budgets.map((budget) => {
    const amount = Number(budget.amount);
    const spent = spendingMap.get(budget.categoryId) || 0;
    const remaining = amount - spent;

    return {
      ...budget,
      amount,
      spent,
      remaining,
      percentage: amount > 0 ? (spent / amount) * 100 : 0,
      exceeded: spent > amount,
    };
  });

  const totalBudget = formattedBudgets.reduce(
    (sum, budget) => sum + budget.amount,
    0
  );

  const totalSpent = formattedBudgets.reduce(
    (sum, budget) => sum + budget.spent,
    0
  );

  return {
    month,
    budgets: formattedBudgets,
    summary: {
      totalBudget,
      totalSpent,
      remaining: totalBudget - totalSpent,
    },
  };
};

export const createBudget = async (userId, data) => {
  const period = getMonthPeriod(data.month);

  const category = await prisma.category.findFirst({
    where: {
      id: data.categoryId,
      userId,
    },
  });

  if (!category) {
    throw new ApiError(404, "Category not found");
  }

  if (category.type !== "EXPENSE") {
    throw new ApiError(
      400,
      "Budgets can only be created for expense categories"
    );
  }

  let budget;

  try {
    budget = await prisma.budget.create({
      data: {
        userId,
        categoryId: data.categoryId,
        amount: data.amount,
        startDate: period.startDate,
        endDate: period.endDate,
      },
      include: {
        category: true,
      },
    });
  } catch (error) {
    if (error.code === "P2002") {
      throw new ApiError(
        409,
        "A budget already exists for this category and month"
      );
    }

    throw error;
  }

  await checkBudgetNotificationsForMonth(userId, data.month);

  return budget;
};

export const updateBudget = async (userId, budgetId, amount) => {
  const budget = await prisma.budget.findFirst({
    where: {
      id: budgetId,
      userId,
    },
  });

  if (!budget) {
    throw new ApiError(404, "Budget not found");
  }

  const updatedBudget = await prisma.budget.update({
    where: {
      id: budgetId,
    },
    data: {
      amount,
    },
    include: {
      category: true,
    },
  });

  await checkBudgetNotificationsForMonth(
    userId,
    getMonthFromDate(budget.startDate)
  );

  return updatedBudget;
};

export const deleteBudget = async (userId, budgetId) => {
  const budget = await prisma.budget.findFirst({
    where: {
      id: budgetId,
      userId,
    },
  });

  if (!budget) {
    throw new ApiError(404, "Budget not found");
  }

  await prisma.budget.delete({
    where: {
      id: budgetId,
    },
  });

  return true;
};

// ---------------- OVERALL MONTHLY BUDGET ----------------

export const getMonthlyBudget = async (userId, month) => {
  const period = getMonthPeriod(month);

  const [monthlyBudget, spending] = await Promise.all([
    prisma.monthlyBudget.findUnique({
      where: {
        userId_startDate: {
          userId,
          startDate: period.startDate,
        },
      },
    }),

    prisma.transaction.aggregate({
      where: {
        userId,
        type: "EXPENSE",
        transactionDate: {
          gte: period.transactionStart,
          lt: period.transactionEnd,
        },
      },
      _sum: {
        amount: true,
      },
    }),
  ]);

  const spent = Number(spending._sum.amount || 0);

  if (!monthlyBudget) {
    return {
      month,
      budget: null,
      spent,
      remaining: null,
      percentage: null,
      exceeded: false,
    };
  }

  const amount = Number(monthlyBudget.amount);
  const remaining = amount - spent;

  return {
    month,
    budget: {
      ...monthlyBudget,
      amount,
    },
    spent,
    remaining,
    percentage: amount > 0 ? (spent / amount) * 100 : 0,
    exceeded: spent > amount,
  };
};

export const saveMonthlyBudget = async (userId, data) => {
  const period = getMonthPeriod(data.month);

  const monthlyBudget = await prisma.monthlyBudget.upsert({
    where: {
      userId_startDate: {
        userId,
        startDate: period.startDate,
      },
    },
    create: {
      userId,
      amount: data.amount,
      startDate: period.startDate,
    },
    update: {
      amount: data.amount,
    },
  });

  await checkBudgetNotificationsForMonth(userId, data.month);

  return {
    ...monthlyBudget,
    amount: Number(monthlyBudget.amount),
  };
};