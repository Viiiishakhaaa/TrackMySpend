import prisma from "../config/prisma.js";
import ApiError from "../utils/ApiError.js";

// Convert money to integer paise to avoid floating-point arithmetic errors.
const toPaise = (amount) => Math.round(Number(amount) * 100);

const fromPaise = (amount) => (amount / 100).toFixed(2);

// Run financial changes in a serializable transaction.
// Retry when PostgreSQL detects a concurrent transaction conflict.
const runFinancialTransaction = async (callback) => {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await prisma.$transaction(callback, {
        isolationLevel: "Serializable",
      });
    } catch (error) {
      if (error.code === "P2034" && attempt < 3) {
        continue;
      }

      if (error.code === "P2034") {
        throw new ApiError(
          409,
          "Another financial update is in progress. Please try again."
        );
      }

      throw error;
    }
  }
};

// Calculate the user's available balance inside a transaction.
const getAvailableBalancePaise = async (tx, userId) => {
  const [
    user,
    income,
    expenses,
    movements,
  ] = await Promise.all([
    tx.user.findUnique({
      where: { id: userId },
      select: { initialBalance: true },
    }),

    tx.transaction.aggregate({
      where: { userId, type: "INCOME" },
      _sum: { amount: true },
    }),

    tx.transaction.aggregate({
      where: { userId, type: "EXPENSE" },
      _sum: { amount: true },
    }),

    tx.savingsMovement.groupBy({
      by: ["type"],
      where: { userId },
      _sum: { amount: true },
    }),
  ]);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  let balance =
    toPaise(user.initialBalance || 0) +
    toPaise(income._sum.amount || 0) -
    toPaise(expenses._sum.amount || 0);

  for (const movement of movements) {
    const amount = toPaise(movement._sum.amount || 0);

    if (movement.type === "CONTRIBUTION") {
      balance -= amount;
    } else {
      balance += amount;
    }
  }

  return balance;
};

// Fetch all savings goals belonging to a user.
export const getSavingsGoals = async (userId) => {
  return prisma.savingsGoal.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
};

// Fetch the movement history for one goal.
export const getSavingsGoalMovements = async (userId, goalId) => {
  await findUserGoal(userId, goalId);

  return prisma.savingsMovement.findMany({
    where: {
      userId,
      goalId,
    },
    orderBy: { createdAt: "desc" },
  });
};

// Create a new savings goal.
export const createSavingsGoal = async (userId, data) => {
  return prisma.savingsGoal.create({
    data: {
      userId,
      name: data.name,
      targetAmount: data.targetAmount,
      currentAmount: "0.00",
      deadline: data.deadline
        ? new Date(`${data.deadline}T00:00:00.000Z`)
        : null,
      status: "ACTIVE",
    },
  });
};

// Find a goal and verify that it belongs to the logged-in user.
const findUserGoal = async (userId, goalId, tx = prisma) => {
  const goal = await tx.savingsGoal.findFirst({
    where: {
      id: goalId,
      userId,
    },
  });

  if (!goal) {
    throw new ApiError(404, "Savings goal not found");
  }

  return goal;
};

// Update goal details.
export const updateSavingsGoal = async (userId, goalId, data) => {
  const existingGoal = await findUserGoal(userId, goalId);

  const updatedTarget =
    data.targetAmount !== undefined
      ? Number(data.targetAmount)
      : Number(existingGoal.targetAmount);

  const currentAmount = Number(existingGoal.currentAmount);

  let status = existingGoal.status;

  if (status !== "PAUSED") {
    status =
      currentAmount >= updatedTarget
        ? "COMPLETED"
        : "ACTIVE";
  }

  return prisma.savingsGoal.update({
    where: { id: goalId },
    data: {
      ...(data.name !== undefined && { name: data.name }),

      ...(data.targetAmount !== undefined && {
        targetAmount: data.targetAmount,
      }),

      ...(data.deadline !== undefined && {
        deadline: data.deadline
          ? new Date(`${data.deadline}T00:00:00.000Z`)
          : null,
      }),

      status,
    },
  });
};

// Add money to a savings goal and deduct it from available balance.
export const addContribution = async (userId, goalId, amount) => {
  const amountPaise = toPaise(amount);

  if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) {
    throw new ApiError(400, "Enter a valid contribution amount");
  }

  return runFinancialTransaction(async (tx) => {
    const goal = await findUserGoal(userId, goalId, tx);

    if (goal.status === "PAUSED") {
      throw new ApiError(
        400,
        "Resume this savings goal before adding money"
      );
    }

    if (goal.status === "COMPLETED") {
      throw new ApiError(
        400,
        "This savings goal is already completed"
      );
    }

    const availableBalance = await getAvailableBalancePaise(
      tx,
      userId
    );

    if (amountPaise > availableBalance) {
      throw new ApiError(
        400,
        `Insufficient balance. Available balance: ₹${fromPaise(
          Math.max(0, availableBalance)
        )}`
      );
    }

    const newCurrentAmount =
      toPaise(goal.currentAmount) + amountPaise;

    const status =
      newCurrentAmount >= toPaise(goal.targetAmount)
        ? "COMPLETED"
        : "ACTIVE";

    const updatedGoal = await tx.savingsGoal.update({
      where: { id: goalId },
      data: {
        currentAmount: fromPaise(newCurrentAmount),
        status,
      },
    });

    await tx.savingsMovement.create({
      data: {
        userId,
        goalId,
        goalName: goal.name,
        type: "CONTRIBUTION",
        amount: fromPaise(amountPaise),
      },
    });

    return updatedGoal;
  });
};

// Withdraw money from a goal and return it to available balance.
export const withdrawFromGoal = async (userId, goalId, amount) => {
  const amountPaise = toPaise(amount);

  if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) {
    throw new ApiError(400, "Enter a valid withdrawal amount");
  }

  return runFinancialTransaction(async (tx) => {
    const goal = await findUserGoal(userId, goalId, tx);

    const currentAmount = toPaise(goal.currentAmount);

    if (amountPaise > currentAmount) {
      throw new ApiError(
        400,
        "Withdrawal amount cannot exceed the amount saved in this goal"
      );
    }

    const newCurrentAmount = currentAmount - amountPaise;

    const status =
      goal.status === "PAUSED"
        ? "PAUSED"
        : newCurrentAmount >= toPaise(goal.targetAmount)
          ? "COMPLETED"
          : "ACTIVE";

    const updatedGoal = await tx.savingsGoal.update({
      where: { id: goalId },
      data: {
        currentAmount: fromPaise(newCurrentAmount),
        status,
      },
    });

    await tx.savingsMovement.create({
      data: {
        userId,
        goalId,
        goalName: goal.name,
        type: "WITHDRAWAL",
        amount: fromPaise(amountPaise),
      },
    });

    return updatedGoal;
  });
};

// Pause or resume a savings goal.
export const updateGoalStatus = async (userId, goalId, status) => {
  const existingGoal = await findUserGoal(userId, goalId);

  if (existingGoal.status === "COMPLETED") {
    throw new ApiError(
      400,
      "A completed goal cannot be paused or resumed"
    );
  }

  const currentAmount = toPaise(existingGoal.currentAmount);
  const targetAmount = toPaise(existingGoal.targetAmount);

  const finalStatus =
    status === "PAUSED"
      ? "PAUSED"
      : currentAmount >= targetAmount
        ? "COMPLETED"
        : "ACTIVE";

  return prisma.savingsGoal.update({
    where: { id: goalId },
    data: { status: finalStatus },
  });
};

// Delete a goal and return its remaining saved money to available balance.
export const deleteSavingsGoal = async (userId, goalId) => {
  return runFinancialTransaction(async (tx) => {
    const goal = await findUserGoal(userId, goalId, tx);

    const remainingAmount = toPaise(goal.currentAmount);

    if (remainingAmount > 0) {
      await tx.savingsMovement.create({
        data: {
          userId,
          goalId,
          goalName: goal.name,
          type: "GOAL_DELETION_RETURN",
          amount: fromPaise(remainingAmount),
        },
      });
    }

    await tx.savingsGoal.delete({
      where: { id: goalId },
    });

    return true;
  });
};