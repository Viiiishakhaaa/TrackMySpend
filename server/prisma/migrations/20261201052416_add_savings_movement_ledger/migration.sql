-- CreateEnum
CREATE TYPE "SavingsMovementType" AS ENUM ('CONTRIBUTION', 'WITHDRAWAL', 'GOAL_DELETION_RETURN');

-- CreateTable
CREATE TABLE "SavingsMovement" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "goalId" UUID,
    "goalName" VARCHAR(100) NOT NULL,
    "type" "SavingsMovementType" NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SavingsMovement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SavingsMovement_userId_createdAt_idx" ON "SavingsMovement"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "SavingsMovement_goalId_createdAt_idx" ON "SavingsMovement"("goalId", "createdAt");

-- AddForeignKey
ALTER TABLE "SavingsMovement" ADD CONSTRAINT "SavingsMovement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavingsMovement" ADD CONSTRAINT "SavingsMovement_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "SavingsGoal"("id") ON DELETE SET NULL ON UPDATE CASCADE;
