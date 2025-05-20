
import type {
  Item as PrismaItem,
  StorageLocation as PrismaStorageLocation,
  Category as PrismaCategory,
  Unit as PrismaUnit,
  Supplier as PrismaSupplier,
  StaffMember as PrismaStaffMember,
  Grade as PrismaGrade,
  Requisition as PrismaRequisition,
  RequisitionItem as PrismaRequisitionItemPrisma,
  Fulfillment as PrismaFulfillment,
  FulfillmentItem as PrismaFulfillmentItem,
  PurchaseOrder as PrismaPurchaseOrder,
  PurchaseOrderItem as PrismaPurchaseOrderItemPrisma,
  AuditLogEntry as PrismaAuditLogEntry,
} from '@prisma/client';

import type {
    Item, StorageLocation, Category, Unit, Supplier, StaffMember, Grade,
    Requisition, RequisitionItem,
    Fulfillment, FulfillmentItem as FulfillmentItemType,
    PurchaseOrder, PurchaseOrderItem,
    AuditLogEntry
} from '@/lib/types';


import { getDisplayValue } from '../utils';

// Helper to process generic Prisma timestamps and potentially other common fields
const processBasePrismaDates = (record: any) => {
  if (!record) return null; // Handle null input gracefully
  return {
    ...record,
    // Ensure date fields exist before trying to convert
    createdAt: record.createdAt ? new Date(record.createdAt) : new Date(0),
    updatedAt: record.updatedAt ? new Date(record.updatedAt) : new Date(0),
  };
};

export const processApiItem = (item: any): Item => {
  const baseProcessed = processBasePrismaDates(item);
  if (!baseProcessed) return null as unknown as Item; // Should not happen if item is valid

  return {
    ...baseProcessed,
    id: item.id,
    name: getDisplayValue(item.name),
    description: item.description ? getDisplayValue(item.description) : null,
    quantity: Number(item.quantity || 0),
    reorderPoint: Number(item.reorderPoint || 0),
    userId: item.userId || null,
    categoryId: item.categoryId || null,
    unitId: item.unitId || null,
    supplierId: item.supplierId || null,
    locationId: item.locationId || null,
    category: item.category ? processApiCategory(item.category) : null,
    unit: item.unit ? processApiUnit(item.unit) : null,
    supplier: item.supplier ? processApiSupplier(item.supplier) : null,
    location: item.location ? processApiLocation(item.location) : null,
  };
};

export const processApiLocation = (location: any): StorageLocation => {
  const baseProcessed = processBasePrismaDates(location);
  if (!baseProcessed) return null as unknown as StorageLocation;
  return {
    ...baseProcessed,
    id: location.id,
    name: getDisplayValue(location.name),
    description: location.description ? getDisplayValue(location.description) : null,
  };
};

export const processApiCategory = (category: any): Category => {
  const baseProcessed = processBasePrismaDates(category);
  if (!baseProcessed) return null as unknown as Category;
  return {
    ...baseProcessed,
    id: category.id,
    name: getDisplayValue(category.name),
  };
};

export const processApiUnit = (unit: any): Unit => {
  const baseProcessed = processBasePrismaDates(unit);
  if (!baseProcessed) return null as unknown as Unit;
  return {
    ...baseProcessed,
    id: unit.id,
    name: getDisplayValue(unit.name),
  };
};

export const processApiSupplier = (supplier: any): Supplier => {
  const baseProcessed = processBasePrismaDates(supplier);
  if (!baseProcessed) return null as unknown as Supplier;
  return {
    ...baseProcessed,
    id: supplier.id,
    name: getDisplayValue(supplier.name),
    contactName: supplier.contactName ? getDisplayValue(supplier.contactName) : null,
    contactEmail: supplier.contactEmail ? getDisplayValue(supplier.contactEmail) : null,
    contactPhone: supplier.contactPhone ? getDisplayValue(supplier.contactPhone) : null,
  };
};

export const processApiStaff = (staff: any): StaffMember => {
  const baseProcessed = processBasePrismaDates(staff);
  if (!baseProcessed) return null as unknown as StaffMember;
  return {
    ...baseProcessed,
    id: staff.id,
    name: getDisplayValue(staff.name),
    role: getDisplayValue(staff.role),
    department: staff.department ? getDisplayValue(staff.department) : null,
    email: staff.email ? getDisplayValue(staff.email) : null,
    phone: staff.phone ? getDisplayValue(staff.phone) : null,
    userId: staff.userId ? getDisplayValue(staff.userId) : null,
  };
};

export const processApiGrade = (grade: any): Grade => {
  const baseProcessed = processBasePrismaDates(grade);
  if (!baseProcessed) return null as unknown as Grade;
  return {
    ...baseProcessed,
    id: grade.id,
    name: getDisplayValue(grade.name),
    teacherInCharge: grade.teacherInCharge ? getDisplayValue(grade.teacherInCharge) : null,
    studentEnrollment: grade.studentEnrollment === null ? null : Number(grade.studentEnrollment || 0),
  };
};

export const processApiRequisitionItem = (item: any): RequisitionItem => {
  const baseProcessed = processBasePrismaDates(item);
  if (!baseProcessed) return null as unknown as RequisitionItem;
  return {
    ...baseProcessed,
    id: item.id,
    requisitionId: item.requisitionId,
    inventoryItemId: item.inventoryItemId || null,
    itemName: getDisplayValue(item.itemName),
    itemDescription: item.itemDescription ? getDisplayValue(item.itemDescription) : null,
    itemUnit: item.itemUnit ? getDisplayValue(item.itemUnit) : null,
    quantityRequested: Number(item.quantityRequested || 0),
    quantityIssued: Number(item.quantityIssued || 0), // This might be populated by fulfillments
    inventoryItem: item.inventoryItem ? processApiItem(item.inventoryItem) : null,
  };
};

export const processApiRequisition = (req: any): Requisition => {
  const baseProcessed = processBasePrismaDates(req);
  if (!baseProcessed) return null as unknown as Requisition;
  return {
    ...baseProcessed,
    id: req.id,
    requisitionNumber: getDisplayValue(req.requisitionNumber),
    status: getDisplayValue(req.status) as Requisition['status'],
    reason: req.reason ? getDisplayValue(req.reason) : null,
    isAmended: !!req.isAmended,
    userId: getDisplayValue(req.userId),
    dateRequested: req.dateRequested ? new Date(req.dateRequested) : new Date(0),
    dateApproved: req.dateApproved ? new Date(req.dateApproved) : null,
    dateIssued: req.dateIssued ? new Date(req.dateIssued) : null,
    items: Array.isArray(req.items) ? req.items.map(processApiRequisitionItem) : [],
    requestedByType: getDisplayValue(req.requestedByType) as Requisition['requestedByType'],
    requestedByStaffId: req.requestedByStaffId ? getDisplayValue(req.requestedByStaffId) : null,
    requestedByGradeId: req.requestedByGradeId ? getDisplayValue(req.requestedByGradeId) : null,
    approvedById: req.approvedById ? getDisplayValue(req.approvedById) : null,
    // Populated relations
    requestedByStaff: req.requestedByStaff ? processApiStaff(req.requestedByStaff) : null,
    requestedByGrade: req.requestedByGrade ? processApiGrade(req.requestedByGrade) : null,
    approvedBy: req.approvedBy ? processApiStaff(req.approvedBy) : null,
  };
};


export const processApiFulfillmentItem = (item: any): FulfillmentItemType => {
  const baseProcessed = processBasePrismaDates(item);
  if (!baseProcessed) return null as unknown as FulfillmentItemType;
  return {
    ...baseProcessed,
    id: item.id,
    fulfillmentId: item.fulfillmentId,
    inventoryItemId: item.inventoryItemId, // Should be string ID
    itemName: getDisplayValue(item.itemName),
    quantityIssued: Number(item.quantityIssued || 0),
    inventoryItem: item.inventoryItem ? processApiItem(item.inventoryItem) : undefined as unknown as Item, // if not populated, will be undefined
  };
};

export const processApiFulfillment = (ful: any): Fulfillment => {
  const baseProcessed = processBasePrismaDates(ful);
  if (!baseProcessed) return null as unknown as Fulfillment;
  return {
    ...baseProcessed,
    id: ful.id,
    userId: getDisplayValue(ful.userId),
    notes: ful.notes ? getDisplayValue(ful.notes) : null,
    type: getDisplayValue(ful.type) as Fulfillment['type'],
    dateIssued: ful.dateIssued ? new Date(ful.dateIssued) : new Date(0),
    items: Array.isArray(ful.items) ? ful.items.map(processApiFulfillmentItem) : [],
    issuedToType: getDisplayValue(ful.issuedToType) as Fulfillment['issuedToType'],
    issuedToStaffId: ful.issuedToStaffId ? getDisplayValue(ful.issuedToStaffId) : null,
    issuedToGradeId: ful.issuedToGradeId ? getDisplayValue(ful.issuedToGradeId) : null,
    issuedById: getDisplayValue(ful.issuedById),
    requisitionId: ful.requisitionId ? getDisplayValue(ful.requisitionId) : null,
    // Populated relations
    issuedToStaff: ful.issuedToStaff ? processApiStaff(ful.issuedToStaff) : null,
    issuedToGrade: ful.issuedToGrade ? processApiGrade(ful.issuedToGrade) : null,
    issuedBy: ful.issuedBy ? processApiStaff(ful.issuedBy) : undefined as unknown as StaffMember, // Should be populated
    requisition: ful.requisition ? processApiRequisition(ful.requisition) : null,
  };
};

export const processApiPurchaseOrderItem = (item: any): PurchaseOrderItem => {
  const baseProcessed = processBasePrismaDates(item);
  if (!baseProcessed) return null as unknown as PurchaseOrderItem;
  return {
    ...baseProcessed,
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
  };
};

export const processApiPurchaseOrder = (po: any): PurchaseOrder => {
  const baseProcessed = processBasePrismaDates(po);
  if (!baseProcessed) return null as unknown as PurchaseOrder;
  return {
    ...baseProcessed,
    id: po.id,
    poNumber: getDisplayValue(po.poNumber),
    status: getDisplayValue(po.status) as PurchaseOrder['status'],
    userId: getDisplayValue(po.userId),
    notes: po.notes ? getDisplayValue(po.notes) : null,
    totalAmount: po.totalAmount !== null ? Number(po.totalAmount) : null,
    dateGenerated: po.dateGenerated ? new Date(po.dateGenerated) : new Date(0),
    dateApproved: po.dateApproved ? new Date(po.dateApproved) : null,
    dateOrdered: po.dateOrdered ? new Date(po.dateOrdered) : null,
    dateReceived: po.dateReceived ? new Date(po.dateReceived) : null,
    dateCancelled: po.dateCancelled ? new Date(po.dateCancelled) : null,
    items: Array.isArray(po.items) ? po.items.map(processApiPurchaseOrderItem) : [],
    supplierId: po.supplierId ? getDisplayValue(po.supplierId) : null,
    createdById: getDisplayValue(po.createdById),
    approvedById: po.approvedById ? getDisplayValue(po.approvedById) : null,
    // Populated relations
    supplier: po.supplier ? processApiSupplier(po.supplier) : null,
    createdBy: po.createdBy ? processApiStaff(po.createdBy) : undefined as unknown as StaffMember, // Should be populated
    approvedBy: po.approvedBy ? processApiStaff(po.approvedBy) : null,
  };
};

export const processApiAuditLogEntry = (entry: any): AuditLogEntry => {
  const baseProcessed = processBasePrismaDates(entry);
  if (!baseProcessed) return null as unknown as AuditLogEntry;
  return {
    ...baseProcessed,
    id: entry.id,
    timestamp: entry.timestamp ? new Date(entry.timestamp) : new Date(0),
    action: getDisplayValue(entry.action) as AuditLogEntry['action'],
    user: getDisplayValue(entry.user), // This field might be sensitive
    details: getDisplayValue(entry.details),
    status: getDisplayValue(entry.status) as AuditLogEntry['status'],
    targetId: entry.targetId ? getDisplayValue(entry.targetId) : null,
    previousState: entry.previousState, // Assuming JSONB
    newState: entry.newState,           // Assuming JSONB
    userIdClerk: entry.userIdClerk ? getDisplayValue(entry.userIdClerk) : null,
  };
};

    