
import type { 
    Item as PrismaItem, 
    StorageLocation as PrismaStorageLocation,
    Category as PrismaCategory,
    Unit as PrismaUnit,
    Supplier as PrismaSupplier,
    StaffMember as PrismaStaffMember,
    Grade as PrismaGrade,
    Requisition as PrismaRequisition,
    RequisitionItem as PrismaRequisitionItem,
    Fulfillment as PrismaFulfillment,
    FulfillmentItem as PrismaFulfillmentItem,
    PurchaseOrder as PrismaPurchaseOrder,
    PurchaseOrderItem as PrismaPurchaseOrderItem,
    AuditLogEntry as PrismaAuditLogEntry,
    RequisitionStatus as PrismaRequisitionStatus,
    FulfillmentType as PrismaFulfillmentType,
    PurchaseOrderStatus as PrismaPurchaseOrderStatus
} from '@prisma/client';


// Re-export Prisma enums directly if they match your needs
export type { PrismaRequisitionStatus as RequisitionStatus };
export type { PrismaFulfillmentType as FulfillmentType };
export type { PrismaPurchaseOrderStatus as PurchaseOrderStatus };


// Extend Prisma types if needed, or use them directly if they are sufficient.
// For example, if you need to add client-side-only fields or transform fields.

export interface Category extends PrismaCategory {}
export interface Unit extends PrismaUnit {}
export interface Supplier extends PrismaSupplier {}
export interface StorageLocation extends PrismaStorageLocation {}

export interface Item extends Omit<PrismaItem, 'location' | 'category' | 'unit' | 'supplier'> {
  location?: StorageLocation | null; // Make relation optional to match schema
  category?: Category | null;
  unit?: Unit | null;
  supplier?: Supplier | null;
}
export interface BatchItemUpdates extends Partial<Pick<Item, 'categoryId' | 'unitId' | 'locationId' | 'supplierId' | 'reorderPoint'>> {}


export interface StaffMember extends PrismaStaffMember {}
export interface Grade extends PrismaGrade {}

export interface RequisitionItem extends Omit<PrismaRequisitionItem, 'inventoryItem' | 'requisition'> {
  inventoryItem?: Item | null; // For potential client-side population
}

export interface Requisition extends Omit<PrismaRequisition, 'items' | 'requestedByStaff' | 'requestedByGrade' | 'approvedBy' | 'fulfillments'> {
  items: RequisitionItem[];
  requestedByStaff?: StaffMember | null;
  requestedByGrade?: Grade | null;
  approvedBy?: StaffMember | null;
  // fulfillments are usually handled separately or as IDs
}

export interface FulfillmentItem extends Omit<PrismaFulfillmentItem, 'inventoryItem' | 'fulfillment'> {
  inventoryItem: Item; // Typically, you'd want the full item details here for display
}
export interface Fulfillment extends Omit<PrismaFulfillment, 'items' | 'issuedToStaff' | 'issuedToGrade' | 'issuedBy' | 'requisition'> {
  items: FulfillmentItem[];
  issuedToStaff?: StaffMember | null;
  issuedToGrade?: Grade | null;
  issuedBy: StaffMember; // Assuming issuedBy is always a staff member and populated
  requisition?: Requisition | null;
}


export interface PurchaseOrderItem extends Omit<PrismaPurchaseOrderItem, 'inventoryItem' | 'purchaseOrder'> {
  inventoryItem?: Item | null;
}
export interface PurchaseOrder extends Omit<PrismaPurchaseOrder, 'items' | 'supplier' | 'createdBy' | 'approvedBy'> {
  items: PurchaseOrderItem[];
  supplier?: Supplier | null;
  createdBy: StaffMember;
  approvedBy?: StaffMember | null;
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
  | 'API_ERROR'
  | 'VIEW_INVENTORY_PAGE' | 'VIEW_REQUISITION_LIST' | 'VIEW_FULFILLMENT_LOG' | 'VIEW_PO_LIST' | 'VIEW_REPORTS_PAGE' | 'VIEW_SETTINGS_PAGE' | 'VIEW_DASHBOARD' | 'VIEW_AUDIT_LOG_PAGE'
  | 'IMPORT_ITEMS_SUCCESS' | 'IMPORT_ITEMS_FAILURE' | 'IMPORT_ITEMS_PARTIAL_FAILURE' | 'EXPORT_INVENTORY_CSV' | 'IMPORT_ITEM_MAPPED_UPDATE'
  | 'IMPORT_FULFILLMENTS_SUCCESS' | 'IMPORT_FULFILLMENTS_FAILURE'
  | 'GENERATE_REPORT'; 

export type AuditLogStatus = 'success' | 'failure' | 'pending' | 'info';

// This can extend or map PrismaAuditLogEntry
export interface AuditLogEntry extends Omit<PrismaAuditLogEntry, 'previousState' | 'newState'> {
  previousState?: Record<string, any> | any[] | null; // Prisma's Json type can be mapped like this
  newState?: Record<string, any> | any[] | null;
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


    