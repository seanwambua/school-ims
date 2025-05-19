import type {
  Item,
  StorageLocation,
  Category,
  Unit,
  Supplier,
  StaffMember,
  Grade,
  Requisition,
  RequisitionItem,
  Fulfillment,
  FulfillmentItem as FulfillmentItemType, // Renamed to avoid conflict
  PurchaseOrder,
  PurchaseOrderItem,
  AuditLogEntry,
} from '@prisma/client';
import { getDisplayValue } from '../utils';

// Helper to process generic Prisma timestamps and potentially other common fields
const processBasePrismaDates = (record: any) => {
  return {
    ...record,
    createdAt: record.createdAt ? new Date(record.createdAt) : new Date(0), // Fallback for safety
    updatedAt: record.updatedAt ? new Date(record.updatedAt) : new Date(0), // Fallback for safety
  };
};

export const processApiItem = (item: any): Item & { category?: Category | null, unit?: Unit | null, supplier?: Supplier | null, location?: StorageLocation | null } => ({
  ...processBasePrismaDates(item),
  name: getDisplayValue(item.name),
  description: item.description ? getDisplayValue(item.description) : null,
  quantity: Number(item.quantity || 0),
  reorderPoint: Number(item.reorderPoint || 0),
  category: item.category ? processApiCategory(item.category) : null,
  unit: item.unit ? processApiUnit(item.unit) : null,
  supplier: item.supplier ? processApiSupplier(item.supplier) : null,
  location: item.location ? processApiLocation(item.location) : null,
});

export const processApiLocation = (location: any): StorageLocation => ({
  ...processBasePrismaDates(location),
  name: getDisplayValue(location.name),
  description: location.description ? getDisplayValue(location.description) : null,
});

export const processApiCategory = (category: any): Category => ({
  ...processBasePrismaDates(category),
  name: getDisplayValue(category.name),
});

export const processApiUnit = (unit: any): Unit => ({
  ...processBasePrismaDates(unit),
  name: getDisplayValue(unit.name),
});

export const processApiSupplier = (supplier: any): Supplier => ({
  ...processBasePrismaDates(supplier),
  name: getDisplayValue(supplier.name),
});

export const processApiStaff = (staff: any): StaffMember => ({
  ...processBasePrismaDates(staff),
  name: getDisplayValue(staff.name),
  role: getDisplayValue(staff.role),
  department: staff.department ? getDisplayValue(staff.department) : null,
  email: staff.email ? getDisplayValue(staff.email) : null,
  phone: staff.phone ? getDisplayValue(staff.phone) : null,
});

export const processApiGrade = (grade: any): Grade => ({
  ...processBasePrismaDates(grade),
  name: getDisplayValue(grade.name),
  teacherInCharge: grade.teacherInCharge ? getDisplayValue(grade.teacherInCharge) : null,
  studentEnrollment: grade.studentEnrollment === null ? null : Number(grade.studentEnrollment || 0),
});

export const processApiRequisitionItem = (item: any): RequisitionItem & { inventoryItem?: Item | null } => ({
  ...processBasePrismaDates(item),
  itemName: getDisplayValue(item.itemName),
  itemDescription: item.itemDescription ? getDisplayValue(item.itemDescription) : null,
  itemUnit: item.itemUnit ? getDisplayValue(item.itemUnit) : null,
  quantityRequested: Number(item.quantityRequested || 0),
  quantityIssued: Number(item.quantityIssued || 0),
  inventoryItem: item.inventoryItem ? processApiItem(item.inventoryItem) : null,
});

export const processApiRequisition = (
    req: any
  ): Requisition & {
    items: (RequisitionItem & { inventoryItem?: Item | null })[];
    requestedByStaff?: StaffMember | null;
    requestedByGrade?: Grade | null;
    approvedBy?: StaffMember | null;
  } => ({
  ...processBasePrismaDates(req),
  requisitionNumber: getDisplayValue(req.requisitionNumber),
  status: getDisplayValue(req.status),
  reason: req.reason ? getDisplayValue(req.reason) : null,
  isAmended: !!req.isAmended,
  dateRequested: req.dateRequested ? new Date(req.dateRequested) : new Date(0),
  dateApproved: req.dateApproved ? new Date(req.dateApproved) : null,
  dateIssued: req.dateIssued ? new Date(req.dateIssued) : null,
  items: Array.isArray(req.items) ? req.items.map(processApiRequisitionItem) : [],
  requestedByType: getDisplayValue(req.requestedByType),
  requestedByStaff: req.requestedByStaff ? processApiStaff(req.requestedByStaff) : null,
  requestedByGrade: req.requestedByGrade ? processApiGrade(req.requestedByGrade) : null,
  approvedBy: req.approvedBy ? processApiStaff(req.approvedBy) : null,
  // Ensure all fields from Prisma model are covered
  userId: req.userId ? getDisplayValue(req.userId) : null,
  approvedById: req.approvedById ? getDisplayValue(req.approvedById) : null,
  requestedByStaffId: req.requestedByStaffId ? getDisplayValue(req.requestedByStaffId) : null,
  requestedByGradeId: req.requestedByGradeId ? getDisplayValue(req.requestedByGradeId) : null,
});


export const processApiFulfillmentItem = (item: any): FulfillmentItemType & { inventoryItem?: Item } => ({
  ...processBasePrismaDates(item),
  itemName: getDisplayValue(item.itemName),
  quantityIssued: Number(item.quantityIssued || 0),
  // Assuming inventoryItem is always populated by API include, otherwise add null check
  inventoryItem: item.inventoryItem ? processApiItem(item.inventoryItem) : undefined as unknown as Item, // Cast if sure it's there
});

export const processApiFulfillment = (
    ful: any
  ): Fulfillment & {
    items: (FulfillmentItemType & { inventoryItem?: Item })[];
    issuedToStaff?: StaffMember | null;
    issuedToGrade?: Grade | null;
    issuedBy?: StaffMember | null;
    requisition?: (Requisition & { items: RequisitionItem[] }) | null;
  } => ({
  ...processBasePrismaDates(ful),
  notes: ful.notes ? getDisplayValue(ful.notes) : null,
  type: getDisplayValue(ful.type),
  dateIssued: ful.dateIssued ? new Date(ful.dateIssued) : new Date(0),
  items: Array.isArray(ful.items) ? ful.items.map(processApiFulfillmentItem) : [],
  issuedToType: getDisplayValue(ful.issuedToType),
  issuedToStaff: ful.issuedToStaff ? processApiStaff(ful.issuedToStaff) : null,
  issuedToGrade: ful.issuedToGrade ? processApiGrade(ful.issuedToGrade) : null,
  issuedBy: ful.issuedBy ? processApiStaff(ful.issuedBy) : null,
  requisition: ful.requisition ? processApiRequisition(ful.requisition) : null,
  userId: ful.userId ? getDisplayValue(ful.userId) : null,
  issuedToStaffId: ful.issuedToStaffId ? getDisplayValue(ful.issuedToStaffId) : null,
  issuedToGradeId: ful.issuedToGradeId ? getDisplayValue(ful.issuedToGradeId) : null,
  issuedById: ful.issuedById ? getDisplayValue(ful.issuedById) : null,
  requisitionId: ful.requisitionId ? getDisplayValue(ful.requisitionId) : null,
});

export const processApiPurchaseOrderItem = (item: any): PurchaseOrderItem & { inventoryItem?: Item | null } => ({
  ...processBasePrismaDates(item),
  itemName: getDisplayValue(item.itemName),
  itemDescription: item.itemDescription ? getDisplayValue(item.itemDescription) : null,
  itemUnit: item.itemUnit ? getDisplayValue(item.itemUnit) : null,
  quantity: Number(item.quantity || 0),
  unitPrice: item.unitPrice !== null ? Number(item.unitPrice) : null, // Keep as number or null
  totalPrice: item.totalPrice !== null ? Number(item.totalPrice) : null, // Keep as number or null
  inventoryItem: item.inventoryItem ? processApiItem(item.inventoryItem) : null,
});

export const processApiPurchaseOrder = (
    po: any
  ): PurchaseOrder & {
    items: (PurchaseOrderItem & { inventoryItem?: Item | null })[];
    supplier?: Supplier | null;
    createdBy?: StaffMember | null;
    approvedBy?: StaffMember | null;
  } => ({
  ...processBasePrismaDates(po),
  poNumber: getDisplayValue(po.poNumber),
  status: getDisplayValue(po.status),
  notes: po.notes ? getDisplayValue(po.notes) : null,
  totalAmount: po.totalAmount !== null ? Number(po.totalAmount) : null,
  dateGenerated: po.dateGenerated ? new Date(po.dateGenerated) : new Date(0),
  dateApproved: po.dateApproved ? new Date(po.dateApproved) : null,
  dateOrdered: po.dateOrdered ? new Date(po.dateOrdered) : null,
  dateReceived: po.dateReceived ? new Date(po.dateReceived) : null,
  dateCancelled: po.dateCancelled ? new Date(po.dateCancelled) : null,
  items: Array.isArray(po.items) ? po.items.map(processApiPurchaseOrderItem) : [],
  supplier: po.supplier ? processApiSupplier(po.supplier) : null,
  createdBy: po.createdBy ? processApiStaff(po.createdBy) : null,
  approvedBy: po.approvedBy ? processApiStaff(po.approvedBy) : null,
  userId: po.userId ? getDisplayValue(po.userId) : null,
  supplierId: po.supplierId ? getDisplayValue(po.supplierId) : null,
  createdById: po.createdById ? getDisplayValue(po.createdById) : null,
  approvedById: po.approvedById ? getDisplayValue(po.approvedById) : null,
});

export const processApiAuditLogEntry = (entry: any): AuditLogEntry => ({
  ...processBasePrismaDates(entry),
  id: entry.id, // id is not encrypted
  timestamp: entry.timestamp ? new Date(entry.timestamp) : new Date(0),
  action: getDisplayValue(entry.action) as AuditLogEntry['action'],
  user: getDisplayValue(entry.user),
  details: getDisplayValue(entry.details),
  status: getDisplayValue(entry.status) as AuditLogEntry['status'],
  targetId: entry.targetId ? getDisplayValue(entry.targetId) : null,
  // JSON fields are typically not encrypted at field level unless special handling
  previousState: entry.previousState,
  newState: entry.newState,
  userIdClerk: entry.userIdClerk ? getDisplayValue(entry.userIdClerk) : null,
});