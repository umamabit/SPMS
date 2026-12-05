-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "remainingAfter" DECIMAL(14,2),
ADD COLUMN     "totalPaidAfter" DECIMAL(14,2);
