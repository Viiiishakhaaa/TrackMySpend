import prisma from "../config/prisma.js";

const getMonthRange = (month) => {
  // Expected format: YYYY-MM
  if (!/^\d{4}-\d{2}$/.test(month)) {
    throw new Error("Month must be in YYYY-MM format");
  }

  const [year, monthNumber] = month.split("-").map(Number);

  if (monthNumber < 1 || monthNumber > 12) {
    throw new Error("Invalid month");
  }

  const start = new Date(year, monthNumber - 1, 1);
  const end = new Date(year, monthNumber, 1);

  return { start, end };
};

const getMonthLabel = (date) =>
  date.toLocaleString("en-IN", {
    month: "long",
    year: "numeric",
  });

const getPercentageChange = (current, previous) => {
  if (previous === 0) {
    return current === 0 ? 0 : null;
  }

  return ((current - previous) / Math.abs(previous)) * 100;
};

const getMonthData = async (userId, month) => {
  const { start, end } = getMonthRange(month);

  const transactions = await prisma.transaction.findMany({
    where: {
      userId,
      transactionDate: {
        gte: start,
        lt: end,
      },
    },
    select: {
      amount: true,
      type: true,
      category: {
        select: {
          name: true,
        },
      },
    },
  });

  let income = 0;
  let expenses = 0;
  const categoryTotals = new Map();

  for (const transaction of transactions) {
    const amount = Number(transaction.amount || 0);

    if (transaction.type === "INCOME") {
      income += amount;
      continue;
    }

    expenses += amount;

    const categoryName = transaction.category?.name || "Uncategorized";
    categoryTotals.set(
      categoryName,
      (categoryTotals.get(categoryName) || 0) + amount
    );
  }

  return {
    month,
    label: getMonthLabel(start),
    income,
    expenses,
    netCashFlow: income - expenses,
    categoryExpenses: Array.from(categoryTotals.entries())
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount),
  };
};

export const getMonthlyComparison = async (userId, firstMonth, secondMonth) => {
  if (!firstMonth || !secondMonth) {
    throw new Error("Both months are required in YYYY-MM format");
  }

  const [first, second] = await Promise.all([
    getMonthData(userId, firstMonth),
    getMonthData(userId, secondMonth),
  ]);

  const difference = (current, previous) => ({
    amount: current - previous,
    percentage: getPercentageChange(current, previous),
  });

  return {
    firstMonth: first,
    secondMonth: second,
    changes: {
      income: difference(second.income, first.income),
      expenses: difference(second.expenses, first.expenses),
      netCashFlow: difference(second.netCashFlow, first.netCashFlow),
    },
  };
};