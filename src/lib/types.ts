
import type { Prisma } from '@prisma/client'; // For Prisma.JsonValue

// Base entity structure
interface BaseEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
}

export type Category = BaseEntity & {
  name: string;
};

export type Unit = BaseEntity & {
  name: string;
};

export type Supplier = BaseEntity & {
  name: string;
  contactName?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
};

export type StorageLocation = BaseEntity & {
  name: string;
  description?: string | null;
};

export interface Item extends BaseEntity {
  name: string;
  description?: string | null;
  quantity: number;
  reorderPoint: number;
  userId?: string | null;
  
  categoryId: string | null; // Keep as ID
  unitId: string | null;     // Keep as ID
  supplierId?: string | null; // Keep as ID
  locationId?: string | null; // Keep as ID

  // For UI display convenience, these can be populated by looking up names from settings store
  category?: string | null; // Name for display
  unit?: string | null;     // Name for display
  supplier?: string | null; // Name for display
  location?: string | null; // Name for display
}
export type BatchItemUpdates = Partial<Pick<Item, 'categoryId' | 'unitId' | 'locationId' | 'supplierId' | 'reorderPoint'>>;


export interface StaffMember extends BaseEntity {
  name: string;
  role: string;
  department?: string | null;
  email?: string | null;
  phone?: string | null;
  userId?: string | null; 
}

export interface Grade extends BaseEntity {
  name: string;
  teacherInCharge?: string | null;
  studentEnrollment?: number | null;
}

export type RequisitionStatus = 'Pending' | 'Approved' | 'PartiallyIssued' | 'Issued' | 'Rejected';

export interface RequisitionItem extends BaseEntity {
  requisitionId: string;
  inventoryItemId?: string | null; 
  itemName: string; 
  itemDescription?: string | null;
  itemUnit?: string | null; 
  quantityRequested: number;
  quantityIssued: number;
  // No longer linking full Item object directly for localStorage persistence
}

export interface Requisition extends BaseEntity {
  requisitionNumber: string;
  requestedByType: 'Staff' | 'Grade';
  requestedByStaffId?: string | null;
  requestedByGradeId?: string | null;
  reason?: string | null;
  status: RequisitionStatus;
  items: RequisitionItem[];
  userId?: string | null; 
  dateRequested: Date;
  dateApproved?: Date | null;
  dateIssued?: Date | null;
  approvedById?: string | null; 
  isAmended: boolean;

  // For UI display, can be populated from settings store based on IDs
  requestedBy?: { id: string; name: string; type: 'Staff' | 'Grade'}; 
  approvedBy?: { id: string; name: string; };
}

export type FulfillmentType = 'Requisition' | 'Impromptu';

export interface FulfillmentItem extends BaseEntity {
  fulfillmentId: string;
  inventoryItemId: string; 
  itemName: string; 
  quantityIssued: number;
}
export interface Fulfillment extends BaseEntity {
  items: FulfillmentItem[];
  issuedToType: 'Staff' | 'Grade';
  issuedToStaffId?: string | null;
  issuedToGradeId?: string | null;
  issuedById: string; 
  dateIssued: Date;
  type: FulfillmentType;
  requisitionId?: string | null;
  notes?: string | null;
  userId?: string | null;

  // For UI display
  issuedTo?: { id: string; name: string; type: 'Staff' | 'Grade'};
  issuedBy?: { id: string; name: string; };
  requisition?: Requisition | null; // Or just requisitionNumber
}

export type PurchaseOrderStatus = 'Draft' | 'Pending Approval' | 'Approved' | 'Ordered' | 'Received' | 'Cancelled';

export interface PurchaseOrderItem extends BaseEntity {
  purchaseOrderId: string;
  inventoryItemId?: string | null;
  itemName: string;
  itemDescription?: string | null;
  itemUnit?: string | null;
  quantity: number;
  unitPrice?: number | null;
  totalPrice?: number | null;
}
export interface PurchaseOrder extends BaseEntity {
  poNumber: string;
  supplierId?: string | null;
  items: PurchaseOrderItem[];
  status: PurchaseOrderStatus;
  notes?: string | null;
  totalAmount?: number | null;
  userId?: string | null; 
  dateGenerated: Date;
  dateApproved?: Date | null;
  dateOrdered?: Date | null;
  dateReceived?: Date | null;
  dateCancelled?: Date | null;
  createdById: string; 
  approvedById?: string | null;

  // For UI display
  supplier?: Supplier | null; // Or just supplierName
  createdBy?: StaffMember;    // Or just createdByName
  approvedBy?: StaffMember | null; // Or just approvedByName
}

export type AuditLogActionType =
  | 'ADD_ITEM' | 'UPDATE_ITEM' | 'DELETE_ITEM' | 'BATCH_DELETE_ITEMS' | 'BATCH_UPDATE_ITEMS'
  | 'ADD_LOCATION' | 'UPDATE_LOCATION' | 'DELETE_LOCATION' | 'BATCH_DELETE_LOCATIONS'
  | 'ADD_STAFF' | 'UPDATE_STAFF' | 'DELETE_STAFF' | 'BATCH_DELETE_STAFF'
  | 'ADD_GRADE' | 'UPDATE_GRADE' | 'DELETE_GRADE' | 'BATCH_DELETE_GRADES'
  | 'ADD_CATEGORY' | 'UPDATE_CATEGORY' | 'DELETE_CATEGORY'
  | 'ADD_UNIT' | 'UPDATE_UNIT' | 'DELETE_UNIT'
  | 'ADD_SUPPLIER' | 'UPDATE_SUPPLIER' | 'DELETE_SUPPLIER'
  | 'CREATE_REQUISITION' | 'UPDATE_REQUISITION' | 'APPROVE_REQUISITION' | 'REJECT_REQUISITION' | 'DELETE_REQUISITION' | 'BATCH_DELETE_REQUISITIONS' | 'AMEND_REQUISITION'
  | 'CREATE_FULFILLMENT' | 'DELETE_FULFILLMENT' | 'BATCH_DELETE_FULFILLMENTS'
  | 'PROCESS_REQUISITION_FULFILLMENT' | 'CREATE_IMPROMPTU_FULFILLMENT'
  | 'CREATE_PO' | 'UPDATE_PO' | 'APPROVE_PO' | 'ORDER_PO' | 'RECEIVE_PO' | 'CANCEL_PO' | 'DELETE_PO' | 'BATCH_DELETE_POS' | 'BATCH_UPDATE_PO_STATUS' | 'BATCH_UPDATE_PO_STATUS_NO_ACTION'
  | 'CREATE_PO_AUTO' | 'CREATE_PO_AUTO_FAILURE' | 'CREATE_PO_AUTO_SKIP'
  | 'LOGIN_SUCCESS' | 'LOGIN_FAILURE' | 'LOGOUT'
  | 'SETTINGS_UPDATE'
  | 'UNKNOWN_ACTION'
  | 'API_ERROR' // Generic API error
  | 'DATA_SYNC_STARTED' | 'DATA_SYNC_SUCCESS' | 'DATA_SYNC_FAILURE' | 'DATA_BACKUP_SUCCESS' | 'DATA_BACKUP_FAILURE'
  | 'LOCAL_STORAGE_ENCRYPTED' | 'LOCAL_STORAGE_DECRYPTED' | 'LOCAL_STORAGE_ENCRYPTION_FAILED' | 'LOCAL_STORAGE_DECRYPTION_FAILED'
  | 'VIEW_INVENTORY_PAGE' | 'VIEW_REQUISITION_LIST' | 'VIEW_FULFILLMENT_LOG' | 'VIEW_PO_LIST' | 'VIEW_REPORTS_PAGE' | 'VIEW_SETTINGS_PAGE' | 'VIEW_DASHBOARD' | 'VIEW_AUDIT_LOG_PAGE'
  | 'IMPORT_ITEMS_SUCCESS' | 'IMPORT_ITEMS_FAILURE' | 'IMPORT_ITEMS_PARTIAL_FAILURE' | 'EXPORT_INVENTORY_CSV' | 'IMPORT_ITEM_MAPPED_UPDATE'
  | 'IMPORT_FULFILLMENTS_SUCCESS' | 'IMPORT_FULFILLMENTS_FAILURE'
  | 'IMPORT_REQUISITIONS_SUCCESS' | 'IMPORT_REQUISITIONS_FAILURE'
  | 'EXPORT_REQUISITIONS' | 'EXPORT_FULFILLMENTS'
  | 'GENERATE_REPORT';

export type AuditLogStatus = 'success' | 'failure' | 'pending' | 'info';

export interface AuditLogEntry extends BaseEntity {
  timestamp: Date;
  action: AuditLogActionType;
  user: string; // User identifier (e.g., email or name from placeholder)
  details: string;
  status: AuditLogStatus;
  targetId?: string | null;
  previousState?: Prisma.JsonValue | null; // Using Prisma's JsonValue for flexibility
  newState?: Prisma.JsonValue | null;     // Using Prisma's JsonValue for flexibility
  userIdClerk?: string | null; // Will be null as Clerk is removed
}

export interface RequisitionSummaryItem {
  itemId: string;
  itemName: string;
  itemUnit?: string;
  totalRequested: number;
  currentStock: number;
  reorderPoint: number;
  fulfillableBySystemFCFS: number;
}
