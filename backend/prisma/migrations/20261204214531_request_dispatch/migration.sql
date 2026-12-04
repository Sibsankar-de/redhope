-- CreateEnum
CREATE TYPE "InventoryMatchStatus" AS ENUM ('PENDING', 'AVAILABLE', 'PARTIAL', 'UNAVAILABLE');

-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'REQUEST_ROUTED';

-- AlterTable
ALTER TABLE "BloodRequest" ADD COLUMN     "dispatchedAt" TIMESTAMP(3),
ADD COLUMN     "inventoryMatch" "InventoryMatchStatus" NOT NULL DEFAULT 'PENDING';

-- AlterTable
ALTER TABLE "BloodRequestDistribution" ADD COLUMN     "compatibleUnits" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX "BloodRequest_inventoryMatch_status_idx" ON "BloodRequest"("inventoryMatch", "status");


-- Requests created before queued dispatch were already distributed synchronously.
UPDATE "BloodRequest" SET "dispatchedAt" = "createdAt" WHERE "dispatchedAt" IS NULL;
