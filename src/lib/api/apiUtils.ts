
import type {
  Item as PrismaItem,
  StorageLocation as PrismaStorageLocation,
  Category as PrismaCategory,
  Unit as PrismaUnit,
  Supplier as PrismaSupplier,
  StaffMember as PrismaStaffMember,
  Grade as PrismaGrade,
  Requisition as PrismaRequisition,
  RequisitionItem as PrismaRequisitionItemPrisma, // Renamed to avoid conflict
  Fulfillment as PrismaFulfillment,
  FulfillmentItem as PrismaFulfillmentItem,
  PurchaseOrder as PrismaPurchaseOrder,
  PurchaseOrderItem as PrismaPurchaseOrderItemPrisma, // Renamed
  AuditLogEntry as PrismaAuditLogEntry,
} from '@prisma/client';

import type { // Import your application-level types
    Item, StorageLocation, Category, Unit, Supplier, StaffMember, Grade,
    Requisition, RequisitionItem, // RequisitionItem already defined as app type
    Fulfillment, FulfillmentItem as FulfillmentItemType, // FulfillmentItem already defined as app type
    PurchaseOrder, PurchaseOrderItem, // PurchaseOrderItem already defined as app type
    AuditLogEntry
} from '@/lib/types';


import { getDisplayValue } from '../utils';

// Helper to process generic Prisma timestamps and potentially other common fields
const processBasePrismaDates = (record: any) => {
  return {
    ...record,
    createdAt: record.createdAt ? new Date(record.createdAt) : new Date(0), 
    updatedAt: record.updatedAt ? new Date(record.updatedAt) : new Date(0), 
  };
};

// These processors now ensure the output matches your application-level types from @/lib/types
export const processApiItem = (item: any): Item => ({
  ...processBasePrismaDates(item),
  name: getDisplayValue(item.name),
  description: item.description ? getDisplayValue(item.description) : null,
  quantity: Number(item.quantity || 0),
  reorderPoint: Number(item.reorderPoint || 0),
  category: item.category ? processApiCategory(item.category) : null,
  unit: item.unit ? processApiUnit(item.unit) : null,
  supplier: item.supplier ? processApiSupplier(item.supplier) : null,
  location: item.location ? processApiLocation(item.location) : null,
  // Ensure all fields from PrismaItem are mapped to Item
  id: item.id,
  userId: item.userId || null,
  categoryId: item.categoryId || null,
  unitId: item.unitId || null,
  supplierId: item.supplierId || null,
  locationId: item.locationId || null,
});

export const processApiLocation = (location: any): StorageLocation => ({
  ...processBasePrismaDates(location),
  id: location.id,
  name: getDisplayValue(location.name),
  description: location.description ? getDisplayValue(location.description) : null,
});

export const processApiCategory = (category: any): Category => ({
  ...processBasePrismaDates(category),
  id: category.id,
  name: getDisplayValue(category.name),
});

export const processApiUnit = (unit: any): Unit => ({
  ...processBasePrismaDates(unit),
  id: unit.id,
  name: getDisplayValue(unit.name),
});

export const processApiSupplier = (supplier: any): Supplier => ({
  ...processBasePrismaDates(supplier),
  id: supplier.id,
  name: getDisplayValue(supplier.name),
});

export const processApiStaff = (staff: any): StaffMember => ({
  ...processBasePrismaDates(staff),
  id: staff.id,
  name: getDisplayValue(staff.name),
  role: getDisplayValue(staff.role),
  department: staff.department ? getDisplayValue(staff.department) : null,
  email: staff.email ? getDisplayValue(staff.email) : null,
  phone: staff.phone ? getDisplayValue(staff.phone) : null,
  userId: staff.userId ? getDisplayValue(staff.userId) : null, // Clerk User ID
});

export const processApiGrade = (grade: any): Grade => ({
  ...processBasePrismaDates(grade),
  id: grade.id,
  name: getDisplayValue(grade.name),
  teacherInCharge: grade.teacherInCharge ? getDisplayValue(grade.teacherInCharge) : null,
  studentEnrollment: grade.studentEnrollment === null ? null : Number(grade.studentEnrollment || 0),
});

export const processApiRequisitionItem = (item: any): RequisitionItem => ({
  ...processBasePrismaDates(item),
  id: item.id,
  requisitionId: item.requisitionId,
  inventoryItemId: item.inventoryItemId || null,
  itemName: getDisplayValue(item.itemName),
  itemDescription: item.itemDescription ? getDisplayValue(item.itemDescription) : null,
  itemUnit: item.itemUnit ? getDisplayValue(item.itemUnit) : null,
  quantityRequested: Number(item.quantityRequested || 0),
  quantityIssued: Number(item.quantityIssued || 0),
  inventoryItem: item.inventoryItem ? processApiItem(item.inventoryItem) : null,
});

export const processApiRequisition = (req: any): Requisition => ({
  ...processBasePrismaDates(req),
  id: req.id,
  requisitionNumber: getDisplayValue(req.requisitionNumber),
  status: getDisplayValue(req.status) as Requisition['status'],
  reason: req.reason ? getDisplayValue(req.reason) : null,
  isAmended: !!req.isAmended,
  dateRequested: req.dateRequested ? new Date(req.dateRequested) : new Date(0),
  dateApproved: req.dateApproved ? new Date(req.dateApproved) : null,
  dateIssued: req.dateIssued ? new Date(req.dateIssued) : null,
  items: Array.isArray(req.items) ? req.items.map(processApiRequisitionItem) : [],
  requestedByType: getDisplayValue(req.requestedByType) as Requisition['requestedByType'],
  requestedByStaff: req.requestedByStaff ? processApiStaff(req.requestedByStaff) : null,
  requestedByGrade: req.requestedByGrade ? processApiGrade(req.requestedByGrade) : null,
  approvedBy: req.approvedBy ? processApiStaff(req.approvedBy) : null,
  userId: req.userId ? getDisplayValue(req.userId) : null,
  approvedById: req.approvedById ? getDisplayValue(req.approvedById) : null,
  requestedByStaffId: req.requestedByStaffId ? getDisplayValue(req.requestedByStaffId) : null,
  requestedByGradeId: req.requestedByGradeId ? getDisplayValue(req.requestedByGradeId) : null,
});


export const processApiFulfillmentItem = (item: any): FulfillmentItemType => ({
  ...processBasePrismaDates(item),
  id: item.id,
  fulfillmentId: item.fulfillmentId,
  inventoryItemId: item.inventoryItemId,
  itemName: getDisplayValue(item.itemName),
  quantityIssued: Number(item.quantityIssued || 0),
  inventoryItem: item.inventoryItem ? processApiItem(item.inventoryItem) : (undefined as unknown as Item), // if inventoryItem is optional, this needs to be Item | null
});

export const processApiFulfillment = (ful: any): Fulfillment => ({
  ...processBasePrismaDates(ful),
  id: ful.id,
  notes: ful.notes ? getDisplayValue(ful.notes) : null,
  type: getDisplayValue(ful.type) as Fulfillment['type'],
  dateIssued: ful.dateIssued ? new Date(ful.dateIssued) : new Date(0),
  items: Array.isArray(ful.items) ? ful.items.map(processApiFulfillmentItem) : [],
  issuedToType: getDisplayValue(ful.issuedToType) as Fulfillment['issuedToType'],
  issuedToStaff: ful.issuedToStaff ? processApiStaff(ful.issuedToStaff) : null,
  issuedToGrade: ful.issuedToGrade ? processApiGrade(ful.issuedToGrade) : null,
  issuedBy: ful.issuedBy ? processApiStaff(ful.issuedBy) : (undefined as unknown as StaffMember), // Assuming issuedBy is required and always StaffMember
  requisition: ful.requisition ? processApiRequisition(ful.requisition) : null,
  userId: ful.userId ? getDisplayValue(ful.userId) : null,
  issuedToStaffId: ful.issuedToStaffId ? getDisplayValue(ful.issuedToStaffId) : null,
  issuedToGradeId: ful.issuedToGradeId ? getDisplayValue(ful.issuedToGradeId) : null,
  issuedById: ful.issuedById ? getDisplayValue(ful.issuedById) : "", // Ensuring it's a string if not null
  requisitionId: ful.requisitionId ? getDisplayValue(ful.requisitionId) : null,
});

export const processApiPurchaseOrderItem = (item: any): PurchaseOrderItem => ({
  ...processBasePrismaDates(item),
  id: item.id,
  purchaseOrderId: item.purchaseOrderId,
  inventoryItemId: item.inventoryItemId || null,
  itemName: getDisplayValue(item.itemName),
  itemDescription: item.itemDescription ? getDisplayValue(item.itemDescription) : null,
  itemUnit: item.itemUnit ? getDisplayValue(item.itemUnit) : null,
  quantity: Number(item.quantity || 0),
  unitPrice: item.unitPrice !== null ? Number(item.unitPrice) : null, 
  totalPrice: item.totalPrice !== null ? Number(item.totalPrice) : null, 
  inventoryItem: item.inventoryItem ? processApiItem(item.inventoryItem) : null,
});

export const processApiPurchaseOrder = (po: any): PurchaseOrder => ({
  ...processBasePrismaDates(po),
  id: po.id,
  poNumber: getDisplayValue(po.poNumber),
  status: getDisplayValue(po.status) as PurchaseOrder['status'],
  notes: po.notes ? getDisplayValue(po.notes) : null,
  totalAmount: po.totalAmount !== null ? Number(po.totalAmount) : null,
  dateGenerated: po.dateGenerated ? new Date(po.dateGenerated) : new Date(0),
  dateApproved: po.dateApproved ? new Date(po.dateApproved) : null,
  dateOrdered: po.dateOrdered ? new Date(po.dateOrdered) : null,
  dateReceived: po.dateReceived ? new Date(po.dateReceived) : null,
  dateCancelled: po.dateCancelled ? new Date(po.dateCancelled) : null,
  items: Array.isArray(po.items) ? po.items.map(processApiPurchaseOrderItem) : [],
  supplier: po.supplier ? processApiSupplier(po.supplier) : null,
  createdBy: po.createdBy ? processApiStaff(po.createdBy) : (undefined as unknown as StaffMember), // Assuming createdBy is required
  approvedBy: po.approvedBy ? processApiStaff(po.approvedBy) : null,
  userId: po.userId ? getDisplayValue(po.userId) : null,
  supplierId: po.supplierId ? getDisplayValue(po.supplierId) : null,
  createdById: po.createdById ? getDisplayValue(po.createdById) : "", // Assuming createdById is string
  approvedById: po.approvedById ? getDisplayValue(po.approvedById) : null,
});

export const processApiAuditLogEntry = (entry: any): AuditLogEntry => ({
  ...processBasePrismaDates(entry),
  id: entry.id, 
  timestamp: entry.timestamp ? new Date(entry.timestamp) : new Date(0),
  action: getDisplayValue(entry.action) as AuditLogEntry['action'],
  user: getDisplayValue(entry.user),
  details: getDisplayValue(entry.details),
  status: getDisplayValue(entry.status) as AuditLogEntry['status'],
  targetId: entry.targetId ? getDisplayValue(entry.targetId) : null,
  previousState: entry.previousState, 
  newState: entry.newState,
  userIdClerk: entry.userIdClerk ? getDisplayValue(entry.userIdClerk) : null,
});
