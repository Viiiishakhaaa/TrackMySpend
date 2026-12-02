import prisma from "../config/prisma.js";

export const getDashboardSummary = async (userId) => {
  const now = new Date();

  const currentMonthStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    1
  );

  const nextMonthStart = new Date(
    now.getFullYear(),
    now.getMonth() + 1,
    1
  );

  const previousMonthStart = new Date(
    now.getFullYear(),
    now.getMonth() - 1,
    1
  );

  const chartStart = new Date(
    now.getFullYear(),
    now.getMonth() - 5,
    1
  );

  const [
    user,
    allIncome,
    allExpenses,
    monthlyIncome,
    monthlyExpenses,
    previousMonthIncome,
    previousMonthExpenses,
    chartTransactions,
    categoryTransactions,
    recentTransactions,
    savingsMovements,
    savedGoals,
  ] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        initialBalance: true,
        currency: true,
      },
    }),

    prisma.transaction.aggregate({
      where: { userId, type: "INCOME" },
      _sum: { amount: true },
    }),

    prisma.transaction.aggregate({
      where: { userId, type: "EXPENSE" },
      _sum: { amount: true },
    }),

    prisma.transaction.aggregate({
      where: {
        userId,
        type: "INCOME",
        transactionDate: {
          gte: currentMonthStart,
          lt: nextMonthStart,
        },
      },
      _sum: { amount: true },
    }),

    prisma.transaction.aggregate({
      where: {
        userId,
        type: "EXPENSE",
        transactionDate: {
          gte: currentMonthStart,
          lt: nextMonthStart,
        },
      },
      _sum: { amount: true },
    }),

    prisma.transaction.aggregate({
      where: {
        userId,
        type: "INCOME",
        transactionDate: {
          gte: previousMonthStart,
          lt: currentMonthStart,
        },
      },
      _sum: { amount: true },
    }),

    prisma.transaction.aggregate({
      where: {
        userId,
        type: "EXPENSE",
        transactionDate: {
          gte: previousMonthStart,
          lt: currentMonthStart,
        },
      },
      _sum: { amount: true },
    }),

    prisma.transaction.findMany({
      where: {
        userId,
        transactionDate: {
          gte: chartStart,
          lt: nextMonthStart,
        },
      },
      select: {
        amount: true,
        type: true,
        transactionDate: true,
      },
      orderBy: { transactionDate: "asc" },
    }),

    prisma.transaction.findMany({
      where: {
        userId,
        type: "EXPENSE",
        transactionDate: {
          gte: currentMonthStart,
          lt: nextMonthStart,
        },
      },
      select: {
        amount: true,
        category: {
          select: {
            name: true,
          },
        },
      },
    }),

    prisma.transaction.findMany({
      where: { userId },
      include: { category: true },
      orderBy: { transactionDate: "desc" },
      take: 5,
    }),

    prisma.savingsMovement.groupBy({
      by: ["type"],
      where: { userId },
      _sum: { amount: true },
    }),

    prisma.savingsGoal.aggregate({
      where: { userId },
      _sum: { currentAmount: true },
    }),
  ]);

  if (!user) {
    throw new Error("User not found");
  }

  const initialBalance = Number(user.initialBalance || 0);
  const totalIncome = Number(allIncome._sum.amount || 0);
  const totalExpenses = Number(allExpenses._sum.amount || 0);

  const thisMonthIncome = Number(monthlyIncome._sum.amount || 0);
  const thisMonthExpenses = Number(monthlyExpenses._sum.amount || 0);

  const lastMonthIncome = Number(previousMonthIncome._sum.amount || 0);
  const lastMonthExpenses = Number(previousMonthExpenses._sum.amount || 0);

  const contributionTotal = savingsMovements
    .filter((item) => item.type === "CONTRIBUTION")
    .reduce(
      (sum, item) => sum + Number(item._sum.amount || 0),
      0
    );

  const returnedTotal = savingsMovements
    .filter((item) =>
      ["WITHDRAWAL", "GOAL_DELETION_RETURN"].includes(item.type)
    )
    .reduce(
      (sum, item) => sum + Number(item._sum.amount || 0),
      0
    );

  // Savings contributions move money out of available balance.
  // Withdrawals and deleted-goal returns move it back.
  const balance =
    initialBalance +
    totalIncome -
    totalExpenses -
    contributionTotal +
    returnedTotal;

  const savings = thisMonthIncome - thisMonthExpenses;
  const lastMonthSavings = lastMonthIncome - lastMonthExpenses;

  const totalGoalSavings = Number(
    savedGoals._sum.currentAmount || 0
  );

  const getPercentageChange = (current, previous) => {
    if (previous === 0) {
      return current === 0 ? 0 : null;
    }

    return ((current - previous) / Math.abs(previous)) * 100;
  };

  const monthLabel = (date) =>
    date.toLocaleString("en-IN", {
      month: "long",
      year: "numeric",
    });

  const monthlyComparison = {
    currentMonth: {
      label: monthLabel(currentMonthStart),
      income: thisMonthIncome,
      expenses: thisMonthExpenses,
      netCashFlow: savings,
    },
    previousMonth: {
      label: monthLabel(previousMonthStart),
      income: lastMonthIncome,
      expenses: lastMonthExpenses,
      netCashFlow: lastMonthSavings,
    },
    changes: {
      income: {
        amount: thisMonthIncome - lastMonthIncome,
        percentage: getPercentageChange(
          thisMonthIncome,
          lastMonthIncome
        ),
      },
      expenses: {
        amount: thisMonthExpenses - lastMonthExpenses,
        percentage: getPercentageChange(
          thisMonthExpenses,
          lastMonthExpenses
        ),
      },
      netCashFlow: {
        amount: savings - lastMonthSavings,
        percentage: getPercentageChange(
          savings,
          lastMonthSavings
        ),
      },
    },
  };

  const monthlyData = [];

  for (let i = 5; i >= 0; i--) {
    const date = new Date(
      now.getFullYear(),
      now.getMonth() - i,
      1
    );

    monthlyData.push({
      key: `${date.getFullYear()}-${date.getMonth()}`,
      month: date.toLocaleString("en-IN", {
        month: "short",
      }),
      income: 0,
      expenses: 0,
    });
  }

  for (const transaction of chartTransactions) {
    const date = new Date(transaction.transactionDate);
    const key = `${date.getFullYear()}-${date.getMonth()}`;

    const month = monthlyData.find((item) => item.key === key);

    if (!month) continue;

    const amount = Number(transaction.amount);

    if (transaction.type === "INCOME") {
      month.income += amount;
    } else {
      month.expenses += amount;
    }
  }

  const cashFlow = monthlyData.map((month) => ({
    month: month.month,
    income: month.income,
    expenses: month.expenses,
  }));

  const categoryTotals = new Map();

  for (const transaction of categoryTransactions) {
    const categoryName = transaction.category?.name || "Uncategorized";
    const amount = Number(transaction.amount || 0);

    categoryTotals.set(
      categoryName,
      (categoryTotals.get(categoryName) || 0) + amount
    );
  }

  const categoryExpenses = Array.from(categoryTotals.entries())
    .map(([name, amount]) => ({
      name,
      amount,
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    currency: user.currency,

    overview: {
      balance,
      totalIncome,
      totalExpenses,
      savings,
      thisMonthIncome,
      thisMonthExpenses,
      totalGoalSavings,
    },

    cashFlow,
    categoryExpenses,
    recentTransactions,
    monthlyComparison,
  };
};