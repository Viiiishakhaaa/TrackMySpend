/*
  Warnings:

  - A unique constraint covering the columns `[recurringRuleId,recurringOccurrenceDate]` on the table `Transaction` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN     "recurringOccurrenceDate" DATE,
ADD COLUMN     "recurringRuleId" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "Transaction_recurringRuleId_recurringOccurrenceDate_key" ON "Transaction"("recurringRuleId", "recurringOccurrenceDate");

-- AddForeignKey
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_recurringRuleId_fkey" FOREIGN KEY ("recurringRuleId") REFERENCES "RecurringTransaction"("id") ON DELETE SET NULL ON UPDATE CASCADE;
