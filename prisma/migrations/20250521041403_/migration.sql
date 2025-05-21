/*
  Warnings:

  - Made the column `inventoryItemId` on table `FulfillmentItem` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE "FulfillmentItem" DROP CONSTRAINT "FulfillmentItem_inventoryItemId_fkey";

-- DropIndex
DROP INDEX "AuditLogEntry_action_idx";

-- DropIndex
DROP INDEX "AuditLogEntry_targetId_idx";

-- DropIndex
DROP INDEX "AuditLogEntry_timestamp_idx";

-- DropIndex
DROP INDEX "AuditLogEntry_user_idx";

-- DropIndex
DROP INDEX "Fulfillment_issuedById_idx";

-- DropIndex
DROP INDEX "Fulfillment_issuedToGradeId_idx";

-- DropIndex
DROP INDEX "Fulfillment_issuedToStaffId_idx";

-- DropIndex
DROP INDEX "Fulfillment_requisitionId_idx";

-- DropIndex
DROP INDEX "FulfillmentItem_fulfillmentId_idx";

-- DropIndex
DROP INDEX "FulfillmentItem_inventoryItemId_idx";

-- DropIndex
DROP INDEX "Item_categoryId_idx";

-- DropIndex
DROP INDEX "Item_locationId_idx";

-- DropIndex
DROP INDEX "Item_name_idx";

-- DropIndex
DROP INDEX "Item_supplierId_idx";

-- DropIndex
DROP INDEX "Item_unitId_idx";

-- DropIndex
DROP INDEX "PurchaseOrder_createdById_idx";

-- DropIndex
DROP INDEX "PurchaseOrder_status_idx";

-- DropIndex
DROP INDEX "PurchaseOrder_supplierId_idx";

-- DropIndex
DROP INDEX "PurchaseOrderItem_inventoryItemId_idx";

-- DropIndex
DROP INDEX "PurchaseOrderItem_purchaseOrderId_idx";

-- DropIndex
DROP INDEX "Requisition_requestedByGradeId_idx";

-- DropIndex
DROP INDEX "Requisition_requestedByStaffId_idx";

-- DropIndex
DROP INDEX "Requisition_status_idx";

-- DropIndex
DROP INDEX "RequisitionItem_inventoryItemId_idx";

-- DropIndex
DROP INDEX "RequisitionItem_requisitionId_idx";

-- AlterTable
ALTER TABLE "AuditLogEntry" ADD COLUMN     "staffMemberId" TEXT;

-- AlterTable
ALTER TABLE "FulfillmentItem" ALTER COLUMN "inventoryItemId" SET NOT NULL;

-- RenameForeignKey
ALTER TABLE "Requisition" RENAME CONSTRAINT "requisition_requested_by_grade_fkey" TO "Requisition_requestedByGradeId_fkey";

-- RenameForeignKey
ALTER TABLE "Requisition" RENAME CONSTRAINT "requisition_requested_by_staff_fkey" TO "Requisition_requestedByStaffId_fkey";

-- AddForeignKey
ALTER TABLE "FulfillmentItem" ADD CONSTRAINT "FulfillmentItem_inventoryItemId_fkey" FOREIGN KEY ("inventoryItemId") REFERENCES "Item"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLogEntry" ADD CONSTRAINT "AuditLogEntry_staffMemberId_fkey" FOREIGN KEY ("staffMemberId") REFERENCES "StaffMember"("id") ON DELETE SET NULL ON UPDATE CASCADE;
