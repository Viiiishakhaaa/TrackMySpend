import prisma from "../config/prisma.js";

const toAmount = (value) => Number(value || 0);

const monthStart = (date) =>
  new Date(date.getFullYear(), date.getMonth(), 1);

const monthLabel = (date) =>
  date.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

const percentageChange = (current, previous) => {
  if (previous === 0) return current === 0 ? 0 : null;
  return ((current - previous) / Math.abs(previous)) * 100;
};

export const getAthenaSpendingAnalysis = async (userId) => {
  const now = new Date();
  const currentStart = monthStart(now);
  const nextStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const previousStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  const [currentTransactions, previousTransactions, allExpenseTransactions] =
    await Promise.all([
      prisma.transaction.findMany({
        where: {
          userId,
          transactionDate: {
            gte: currentStart,
            lt: nextStart,
          },
        },
        include: {
          category: {
            select: { name: true },
          },
        },
        orderBy: { transactionDate: "desc" },
      }),

      prisma.transaction.findMany({
        where: {
          userId,
          type: "EXPENSE",
          transactionDate: {
            gte: previousStart,
            lt: currentStart,
          },
        },
        select: { amount: true },
      }),

      prisma.transaction.findMany({
        where: {
          userId,
          type: "EXPENSE",
        },
        select: {
          amount: true,
          category: {
            select: { name: true },
          },
        },
      }),
    ]);

  const currentIncome = currentTransactions
    .filter((transaction) => transaction.type === "INCOME")
    .reduce((sum, transaction) => sum + toAmount(transaction.amount), 0);

  const currentExpenses = currentTransactions
    .filter((transaction) => transaction.type === "EXPENSE")
    .reduce((sum, transaction) => sum + toAmount(transaction.amount), 0);

  const previousExpenses = previousTransactions.reduce(
    (sum, transaction) => sum + toAmount(transaction.amount),
    0
  );

  const categoryTotals = new Map();

  for (const transaction of currentTransactions) {
    if (transaction.type !== "EXPENSE") continue;

    const categoryName = transaction.category?.name || "Uncategorised";
    categoryTotals.set(
      categoryName,
      (categoryTotals.get(categoryName) || 0) +
        toAmount(transaction.amount)
    );
  }

  const categories = [...categoryTotals.entries()]
    .map(([name, amount]) => ({
      name,
      amount,
      percentage:
        currentExpenses > 0 ? (amount / currentExpenses) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const lifetimeCategoryTotals = new Map();

  for (const transaction of allExpenseTransactions) {
    const categoryName = transaction.category?.name || "Uncategorised";
    lifetimeCategoryTotals.set(
      categoryName,
      (lifetimeCategoryTotals.get(categoryName) || 0) +
        toAmount(transaction.amount)
    );
  }

  const lifetimeTopCategory = [...lifetimeCategoryTotals.entries()].sort(
    (a, b) => b[1] - a[1]
  )[0];

  const expenseChange = percentageChange(currentExpenses, previousExpenses);
  const insights = [];

  if (currentTransactions.length === 0) {
    insights.push({
      type: "info",
      title: "Your month is waiting to be recorded",
      message:
        "Add this month's transactions to let Athena identify your spending patterns.",
    });
  } else {
    if (categories.length > 0) {
      const topCategory = categories[0];

      insights.push({
        type: "category",
        title: `${topCategory.name} is your largest expense category`,
        message: `${topCategory.name} accounts for ${topCategory.percentage.toFixed(
          1
        )}% of your recorded expenses this month.`,
      });
    }

    if (expenseChange !== null && previousExpenses > 0) {
      const direction =
        expenseChange > 0
          ? "increased"
          : expenseChange < 0
            ? "decreased"
            : "stayed the same";

      insights.push({
        type: "comparison",
        title: `Spending ${direction} compared with last month`,
        message: `Your recorded expenses are ${
          Math.abs(expenseChange).toFixed(1)
        }% ${direction} compared with ${monthLabel(previousStart)}.`,
      });
    } else if (previousExpenses === 0 && currentExpenses > 0) {
      insights.push({
        type: "comparison",
        title: "No previous-month expense baseline",
        message:
          "There are no recorded expenses for last month, so Athena cannot calculate a month-to-month change yet.",
      });
    }

    if (currentIncome > 0) {
      const expenseRatio = (currentExpenses / currentIncome) * 100;

      insights.push({
        type: "cashflow",
        title: "Expense-to-income ratio",
        message: `You have recorded expenses equal to ${expenseRatio.toFixed(
          1
        )}% of your income this month.`,
      });
    }
  }

  return {
    period: {
      label: monthLabel(currentStart),
      previousLabel: monthLabel(previousStart),
    },
    summary: {
      income: currentIncome,
      expenses: currentExpenses,
      net: currentIncome - currentExpenses,
      previousExpenses,
      expenseChangePercentage: expenseChange,
      transactionCount: currentTransactions.length,
    },
    categories,
    lifetimeTopCategory: lifetimeTopCategory
      ? {
          name: lifetimeTopCategory[0],
          amount: lifetimeTopCategory[1],
        }
      : null,
    insights,
  };
};