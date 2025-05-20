/*
  Warnings:

  - The values [SUCCESS,FAILURE,PENDING,INFO] on the enum `AuditLogStatus` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `targetType` on the `AuditLogEntry` table. All the data in the column will be lost.
  - You are about to drop the column `userEmail` on the `AuditLogEntry` table. All the data in the column will be lost.
  - Added the required column `user` to the `AuditLogEntry` table without a default value. This is not possible if the table is not empty.
  - Changed the type of `action` on the `AuditLogEntry` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Made the column `userId` on table `Item` required. This step will fail if there are existing NULL values in that column.
  - Made the column `categoryId` on table `Item` required. This step will fail if there are existing NULL values in that column.
  - Made the column `unitId` on table `Item` required. This step will fail if there are existing NULL values in that column.

*/
-- CreateEnum
CREATE TYPE "AuditLogActionType" AS ENUM ('ADD_ITEM', 'UPDATE_ITEM', 'DELETE_ITEM', 'BATCH_DELETE_ITEMS', 'BATCH_UPDATE_ITEMS', 'ADD_LOCATION', 'UPDATE_LOCATION', 'DELETE_LOCATION', 'BATCH_DELETE_LOCATIONS', 'ADD_STAFF', 'UPDATE_STAFF', 'DELETE_STAFF', 'BATCH_DELETE_STAFF', 'ADD_GRADE', 'UPDATE_GRADE', 'DELETE_GRADE', 'BATCH_DELETE_GRADES', 'ADD_CATEGORY', 'UPDATE_CATEGORY', 'DELETE_CATEGORY', 'ADD_UNIT', 'UPDATE_UNIT', 'DELETE_UNIT', 'ADD_SUPPLIER', 'UPDATE_SUPPLIER', 'DELETE_SUPPLIER', 'CREATE_REQUISITION', 'UPDATE_REQUISITION', 'APPROVE_REQUISITION', 'REJECT_REQUISITION', 'DELETE_REQUISITION', 'BATCH_DELETE_REQUISITIONS', 'AMEND_REQUISITION', 'CREATE_FULFILLMENT', 'DELETE_FULFILLMENT', 'BATCH_DELETE_FULFILLMENTS', 'PROCESS_REQUISITION_FULFILLMENT', 'CREATE_IMPROMPTU_FULFILLMENT', 'CREATE_PO', 'UPDATE_PO', 'APPROVE_PO', 'ORDER_PO', 'RECEIVE_PO', 'CANCEL_PO', 'DELETE_PO', 'BATCH_DELETE_POS', 'BATCH_UPDATE_PO_STATUS', 'BATCH_UPDATE_PO_STATUS_NO_ACTION', 'CREATE_PO_AUTO', 'CREATE_PO_AUTO_FAILURE', 'CREATE_PO_AUTO_SKIP', 'LOGIN_SUCCESS', 'LOGIN_FAILURE', 'LOGOUT', 'SETTINGS_UPDATE', 'UNKNOWN_ACTION', 'API_ERROR', 'VIEW_INVENTORY_PAGE', 'VIEW_REQUISITION_LIST', 'VIEW_FULFILLMENT_LOG', 'VIEW_PO_LIST', 'VIEW_REPORTS_PAGE', 'VIEW_SETTINGS_PAGE', 'VIEW_DASHBOARD', 'VIEW_AUDIT_LOG_PAGE', 'IMPORT_ITEMS_SUCCESS', 'IMPORT_ITEMS_FAILURE', 'IMPORT_ITEMS_PARTIAL_FAILURE', 'EXPORT_INVENTORY_CSV', 'IMPORT_ITEM_MAPPED_UPDATE', 'IMPORT_FULFILLMENTS_SUCCESS', 'IMPORT_FULFILLMENTS_FAILURE', 'GENERATE_REPORT');

-- AlterEnum
BEGIN;
CREATE TYPE "AuditLogStatus_new" AS ENUM ('success', 'failure', 'pending', 'info');
ALTER TABLE "AuditLogEntry" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "AuditLogEntry" ALTER COLUMN "status" TYPE "AuditLogStatus_new" USING ("status"::text::"AuditLogStatus_new");
ALTER TYPE "AuditLogStatus" RENAME TO "AuditLogStatus_old";
ALTER TYPE "AuditLogStatus_new" RENAME TO "AuditLogStatus";
DROP TYPE "AuditLogStatus_old";
COMMIT;

-- AlterEnum
ALTER TYPE "PurchaseOrderStatus" ADD VALUE 'PartiallyReceived';

-- DropForeignKey
ALTER TABLE "Item" DROP CONSTRAINT "Item_categoryId_fkey";

-- DropForeignKey
ALTER TABLE "Item" DROP CONSTRAINT "Item_unitId_fkey";

-- AlterTable
ALTER TABLE "AuditLogEntry" DROP COLUMN "targetType",
DROP COLUMN "userEmail",
ADD COLUMN     "user" TEXT NOT NULL,
DROP COLUMN "action",
ADD COLUMN     "action" "AuditLogActionType" NOT NULL,
ALTER COLUMN "status" DROP DEFAULT;

-- AlterTable
ALTER TABLE "Item" ALTER COLUMN "userId" SET NOT NULL,
ALTER COLUMN "categoryId" SET NOT NULL,
ALTER COLUMN "unitId" SET NOT NULL;

-- AlterTable
ALTER TABLE "PurchaseOrderItem" ALTER COLUMN "unitPrice" DROP DEFAULT,
ALTER COLUMN "totalPrice" DROP DEFAULT;

-- AlterTable
ALTER TABLE "Supplier" ADD COLUMN     "contactEmail" TEXT,
ADD COLUMN     "contactName" TEXT,
ADD COLUMN     "contactPhone" TEXT;

-- CreateIndex
CREATE INDEX "AuditLogEntry_action_idx" ON "AuditLogEntry"("action");

-- CreateIndex
CREATE INDEX "AuditLogEntry_userIdClerk_idx" ON "AuditLogEntry"("userIdClerk");

-- CreateIndex
CREATE INDEX "AuditLogEntry_staffId_idx" ON "AuditLogEntry"("staffId");

-- CreateIndex
CREATE INDEX "AuditLogEntry_targetId_idx" ON "AuditLogEntry"("targetId");

-- CreateIndex
CREATE INDEX "Fulfillment_requisitionId_idx" ON "Fulfillment"("requisitionId");

-- CreateIndex
CREATE INDEX "Fulfillment_issuedToStaffId_idx" ON "Fulfillment"("issuedToStaffId");

-- CreateIndex
CREATE INDEX "Fulfillment_issuedToGradeId_idx" ON "Fulfillment"("issuedToGradeId");

-- CreateIndex
CREATE INDEX "Fulfillment_issuedById_idx" ON "Fulfillment"("issuedById");

-- CreateIndex
CREATE INDEX "FulfillmentItem_fulfillmentId_idx" ON "FulfillmentItem"("fulfillmentId");

-- CreateIndex
CREATE INDEX "FulfillmentItem_inventoryItemId_idx" ON "FulfillmentItem"("inventoryItemId");

-- CreateIndex
CREATE INDEX "Item_name_idx" ON "Item"("name");

-- CreateIndex
CREATE INDEX "Item_categoryId_idx" ON "Item"("categoryId");

-- CreateIndex
CREATE INDEX "Item_supplierId_idx" ON "Item"("supplierId");

-- CreateIndex
CREATE INDEX "Item_locationId_idx" ON "Item"("locationId");

-- CreateIndex
CREATE INDEX "PurchaseOrder_supplierId_idx" ON "PurchaseOrder"("supplierId");

-- CreateIndex
CREATE INDEX "PurchaseOrder_createdById_idx" ON "PurchaseOrder"("createdById");

-- CreateIndex
CREATE INDEX "PurchaseOrder_approvedById_idx" ON "PurchaseOrder"("approvedById");

-- CreateIndex
CREATE INDEX "PurchaseOrder_status_idx" ON "PurchaseOrder"("status");

-- CreateIndex
CREATE INDEX "PurchaseOrderItem_purchaseOrderId_idx" ON "PurchaseOrderItem"("purchaseOrderId");

-- CreateIndex
CREATE INDEX "PurchaseOrderItem_inventoryItemId_idx" ON "PurchaseOrderItem"("inventoryItemId");

-- CreateIndex
CREATE INDEX "Requisition_requestedByStaffId_idx" ON "Requisition"("requestedByStaffId");

-- CreateIndex
CREATE INDEX "Requisition_requestedByGradeId_idx" ON "Requisition"("requestedByGradeId");

-- CreateIndex
CREATE INDEX "Requisition_approvedById_idx" ON "Requisition"("approvedById");

-- CreateIndex
CREATE INDEX "Requisition_status_idx" ON "Requisition"("status");

-- CreateIndex
CREATE INDEX "RequisitionItem_requisitionId_idx" ON "RequisitionItem"("requisitionId");

-- CreateIndex
CREATE INDEX "RequisitionItem_inventoryItemId_idx" ON "RequisitionItem"("inventoryItemId");

-- RenameForeignKey
ALTER TABLE "Fulfillment" RENAME CONSTRAINT "Fulfillment_issuedById_fkey" TO "fulfillment_issued_by_fkey";

-- RenameForeignKey
ALTER TABLE "Fulfillment" RENAME CONSTRAINT "Fulfillment_issuedToGradeId_fkey" TO "fulfillment_issued_to_grade_fkey";

-- RenameForeignKey
ALTER TABLE "Fulfillment" RENAME CONSTRAINT "Fulfillment_issuedToStaffId_fkey" TO "fulfillment_issued_to_staff_fkey";

-- RenameForeignKey
ALTER TABLE "PurchaseOrder" RENAME CONSTRAINT "PurchaseOrder_approvedById_fkey" TO "po_approved_by_fkey";

-- RenameForeignKey
ALTER TABLE "PurchaseOrder" RENAME CONSTRAINT "PurchaseOrder_createdById_fkey" TO "po_created_by_fkey";

-- RenameForeignKey
ALTER TABLE "Requisition" RENAME CONSTRAINT "Requisition_approvedById_fkey" TO "requisition_approved_by_fkey";

-- RenameForeignKey
ALTER TABLE "Requisition" RENAME CONSTRAINT "Requisition_requestedByGradeId_fkey" TO "requisition_requested_by_grade_fkey";

-- RenameForeignKey
ALTER TABLE "Requisition" RENAME CONSTRAINT "Requisition_requestedByStaffId_fkey" TO "requisition_requested_by_staff_fkey";

-- AddForeignKey
ALTER TABLE "Item" ADD CONSTRAINT "Item_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Item" ADD CONSTRAINT "Item_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
