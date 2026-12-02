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

const formatMoney = (value) =>
  `₹${Math.round(value).toLocaleString("en-IN")}`;

export const getAthenaSpendingAnalysis = async (userId) => {
  const now = new Date();
  const currentStart = monthStart(now);
  const nextStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const previousStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1);

  const daysElapsed = now.getDate();
  const daysInMonth = new Date(
    now.getFullYear(),
    now.getMonth() + 1,
    0
  ).getDate();

  const [
    currentTransactions,
    previousTransactions,
    allExpenseTransactions,
    recentHistoricalExpenses,
  ] = await Promise.all([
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

    prisma.transaction.findMany({
      where: {
        userId,
        type: "EXPENSE",
        transactionDate: {
          gte: threeMonthsAgo,
          lt: currentStart,
        },
      },
      select: {
        amount: true,
        transactionDate: true,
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

  // Month-end estimate based on average recorded daily spending so far.
  const projectedExpenses =
    currentExpenses > 0
      ? (currentExpenses / daysElapsed) * daysInMonth
      : null;

  const projectionIncrease =
    projectedExpenses !== null
      ? projectedExpenses - currentExpenses
      : null;

  // Group historical expenses by category and month for the three
  // complete months before the current month.
  const historicalCategoryMonths = new Map();

  for (const transaction of recentHistoricalExpenses) {
    const categoryName = transaction.category?.name || "Uncategorised";
    const transactionDate = new Date(transaction.transactionDate);
    const monthKey = `${transactionDate.getFullYear()}-${transactionDate.getMonth()}`;

    if (!historicalCategoryMonths.has(categoryName)) {
      historicalCategoryMonths.set(categoryName, new Map());
    }

    const categoryMonths = historicalCategoryMonths.get(categoryName);
    categoryMonths.set(
      monthKey,
      (categoryMonths.get(monthKey) || 0) + toAmount(transaction.amount)
    );
  }

  const unusualSpending = [];

  for (const [categoryName, currentAmount] of categoryTotals.entries()) {
    const categoryMonths = historicalCategoryMonths.get(categoryName);

    if (!categoryMonths || categoryMonths.size === 0) continue;

    const historicalTotal = [...categoryMonths.values()].reduce(
      (sum, amount) => sum + amount,
      0
    );

    const averageMonthlySpend = historicalTotal / 3;
    const expectedSpendSoFar =
      averageMonthlySpend * (daysElapsed / daysInMonth);

    if (
      expectedSpendSoFar >= 500 &&
      currentAmount >= expectedSpendSoFar * 1.5
    ) {
      unusualSpending.push({
        category: categoryName,
        currentAmount,
        expectedSpendSoFar,
        averageMonthlySpend,
        multipleOfExpected: currentAmount / expectedSpendSoFar,
      });
    }
  }

  unusualSpending.sort(
    (a, b) => b.multipleOfExpected - a.multipleOfExpected
  );

  // Personalised saving recommendations from recorded cash flow and categories.
  const savingRecommendations = [];

  if (currentIncome > 0 && currentExpenses > currentIncome) {
    const overspend = currentExpenses - currentIncome;

    savingRecommendations.push({
      type: "cashflow",
      title: "Bring spending back within recorded income",
      message: `Your recorded expenses are ${formatMoney(
        overspend
      )} higher than your recorded income this month. Review upcoming non-essential purchases and aim to reduce spending by at least this gap.`,
      suggestedSaving: overspend,
    });
  } else if (currentIncome > 0 && currentExpenses > 0) {
    const remainingAmount = currentIncome - currentExpenses;

    savingRecommendations.push({
      type: "cashflow",
      title: "Protect some of your remaining cash flow",
      message: `You have ${formatMoney(
        remainingAmount
      )} between recorded income and expenses so far. Consider setting aside a portion of it as savings, if essential bills and upcoming payments are covered.`,
      suggestedSaving: Math.max(0, remainingAmount * 0.2),
    });
  }

  const largestCategory = categories[0];

  if (largestCategory && largestCategory.amount >= 500) {
    const potentialSaving = largestCategory.amount * 0.1;

    savingRecommendations.push({
      type: "category",
      category: largestCategory.name,
      title: `Review spending in ${largestCategory.name}`,
      message: `${largestCategory.name} is your largest recorded expense category this month. If some spending in it is optional, reducing it by 10% could free up about ${formatMoney(
        potentialSaving
      )}.`,
      suggestedSaving: potentialSaving,
    });
  }

  if (unusualSpending.length > 0) {
    const unusualCategory = unusualSpending[0];
    const potentialSaving = Math.max(
      0,
      unusualCategory.currentAmount - unusualCategory.expectedSpendSoFar
    );

    savingRecommendations.push({
      type: "unusual-spending",
      category: unusualCategory.category,
      title: `Review the recent increase in ${unusualCategory.category}`,
      message: `Spending in ${unusualCategory.category} is above its recent-history estimate. Check whether the increase was necessary or whether some upcoming purchases can be postponed.`,
      suggestedSaving: potentialSaving,
    });
  }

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
        message: `Your recorded expenses are ${Math.abs(
          expenseChange
        ).toFixed(1)}% ${direction} compared with ${monthLabel(
          previousStart
        )}.`,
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

    if (projectedExpenses !== null) {
      insights.push({
        type: "prediction",
        title: "Month-end expense forecast",
        message: `At your current average spending pace, you may spend about ${formatMoney(
          projectedExpenses
        )} this month.`,
      });
    }

    if (unusualSpending.length > 0) {
      for (const item of unusualSpending) {
        insights.push({
          type: "unusual-spending",
          title: `Unusually high spending in ${item.category}`,
          message: `You have recorded ${formatMoney(
            item.currentAmount
          )} in this category so far, compared with an estimated ${formatMoney(
            item.expectedSpendSoFar
          )} for this point in the month based on the previous three months.`,
        });
      }
    } else {
      insights.push({
        type: "unusual-spending",
        title: "No unusual category spending detected",
        message:
          "Athena did not find any category spending that exceeded its recent-history threshold. More recorded history can improve this comparison.",
      });
    }

    if (savingRecommendations.length > 0) {
      for (const recommendation of savingRecommendations) {
        insights.push({
          type: "saving-recommendation",
          title: recommendation.title,
          message: recommendation.message,
        });
      }
    } else {
      insights.push({
        type: "saving-recommendation",
        title: "Keep recording transactions",
        message:
          "Athena needs recorded income and expense activity to make a useful personalised saving recommendation.",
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
    prediction: {
      projectedExpenses,
      projectionIncrease,
      daysElapsed,
      daysInMonth,
      basedOnRecordedExpenses: currentExpenses,
    },
    unusualSpending,
    savingRecommendations,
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