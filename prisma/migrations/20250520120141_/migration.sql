/*
  Warnings:

  - The values [PartiallyReceived] on the enum `PurchaseOrderStatus` will be removed. If these variants are still used in the database, this will fail.
  - The values [Cancelled] on the enum `RequisitionStatus` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `staffId` on the `AuditLogEntry` table. All the data in the column will be lost.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "PurchaseOrderStatus_new" AS ENUM ('Draft', 'PendingApproval', 'Approved', 'Ordered', 'Received', 'Cancelled');
ALTER TABLE "PurchaseOrder" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "PurchaseOrder" ALTER COLUMN "status" TYPE "PurchaseOrderStatus_new" USING ("status"::text::"PurchaseOrderStatus_new");
ALTER TYPE "PurchaseOrderStatus" RENAME TO "PurchaseOrderStatus_old";
ALTER TYPE "PurchaseOrderStatus_new" RENAME TO "PurchaseOrderStatus";
DROP TYPE "PurchaseOrderStatus_old";
ALTER TABLE "PurchaseOrder" ALTER COLUMN "status" SET DEFAULT 'Draft';
COMMIT;

-- AlterEnum
BEGIN;
CREATE TYPE "RequisitionStatus_new" AS ENUM ('Pending', 'Approved', 'PartiallyIssued', 'Issued', 'Rejected');
ALTER TABLE "Requisition" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Requisition" ALTER COLUMN "status" TYPE "RequisitionStatus_new" USING ("status"::text::"RequisitionStatus_new");
ALTER TYPE "RequisitionStatus" RENAME TO "RequisitionStatus_old";
ALTER TYPE "RequisitionStatus_new" RENAME TO "RequisitionStatus";
DROP TYPE "RequisitionStatus_old";
ALTER TABLE "Requisition" ALTER COLUMN "status" SET DEFAULT 'Pending';
COMMIT;

-- DropForeignKey
ALTER TABLE "AuditLogEntry" DROP CONSTRAINT "AuditLogEntry_staffId_fkey";

-- DropForeignKey
ALTER TABLE "FulfillmentItem" DROP CONSTRAINT "FulfillmentItem_inventoryItemId_fkey";

-- DropForeignKey
ALTER TABLE "Item" DROP CONSTRAINT "Item_categoryId_fkey";

-- DropForeignKey
ALTER TABLE "Item" DROP CONSTRAINT "Item_unitId_fkey";

-- DropIndex
DROP INDEX "AuditLogEntry_staffId_idx";

-- DropIndex
DROP INDEX "AuditLogEntry_userIdClerk_idx";

-- DropIndex
DROP INDEX "PurchaseOrder_approvedById_idx";

-- DropIndex
DROP INDEX "Requisition_approvedById_idx";

-- AlterTable
ALTER TABLE "AuditLogEntry" DROP COLUMN "staffId";

-- AlterTable
ALTER TABLE "FulfillmentItem" ALTER COLUMN "inventoryItemId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Item" ALTER COLUMN "userId" DROP NOT NULL,
ALTER COLUMN "categoryId" DROP NOT NULL,
ALTER COLUMN "unitId" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "AuditLogEntry_timestamp_idx" ON "AuditLogEntry"("timestamp");

-- CreateIndex
CREATE INDEX "AuditLogEntry_user_idx" ON "AuditLogEntry"("user");

-- CreateIndex
CREATE INDEX "Item_unitId_idx" ON "Item"("unitId");

-- RenameForeignKey
ALTER TABLE "Fulfillment" RENAME CONSTRAINT "fulfillment_issued_by_fkey" TO "Fulfillment_issuedById_fkey";

-- RenameForeignKey
ALTER TABLE "PurchaseOrder" RENAME CONSTRAINT "po_approved_by_fkey" TO "PurchaseOrder_approvedById_fkey";

-- RenameForeignKey
ALTER TABLE "PurchaseOrder" RENAME CONSTRAINT "po_created_by_fkey" TO "PurchaseOrder_createdById_fkey";

-- RenameForeignKey
ALTER TABLE "Requisition" RENAME CONSTRAINT "requisition_approved_by_fkey" TO "Requisition_approvedById_fkey";

-- AddForeignKey
ALTER TABLE "Item" ADD CONSTRAINT "Item_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Item" ADD CONSTRAINT "Item_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FulfillmentItem" ADD CONSTRAINT "FulfillmentItem_inventoryItemId_fkey" FOREIGN KEY ("inventoryItemId") REFERENCES "Item"("id") ON DELETE SET NULL ON UPDATE CASCADE;
