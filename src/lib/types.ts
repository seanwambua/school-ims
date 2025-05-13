
import type { ObjectId } from 'mongodb';

export interface Item {
  id: string; 
  name: string;
  description?: string; 
  category: string; 
  quantity: number;
  unit: string; 
  reorderPoint: number;
  supplier?: string; 
  location?: string; 
  lastUpdated: Date; // Ensure this is always present and a Date
}

export interface BatchItemUpdates extends Partial<Pick<Item, 'category' | 'unit' | 'location' | 'supplier' | 'reorderPoint'>> {}


export interface StorageLocation {
    id: string; 
    name: string;
    description?: string;
    lastUpdated: Date; // Added for sync
}


export type RequisitionStatus = 'Pending' | 'Approved' | 'Rejected' | 'Issued' | 'Partially Issued';

export interface RequisitionItem {
  itemId?: string; 
  itemName: string; 
  itemDescription?: string; 
  itemUnit?: string; 
  quantityRequested: number;
  quantityIssued?: number; 
}

export interface Requisition {
  id: string; 
  requisitionNumber: string; 
  requestedBy: {
    id: string;
    name: string;
    type: 'Staff' | 'Grade'; 
  };
  dateRequested: Date;
  items: RequisitionItem[];
  status: RequisitionStatus;
  reason?: string;
  approvedBy?: string; 
  dateApproved?: Date;
  dateIssued?: Date; 
  notes?: string;
  isAmended?: boolean; 
  lastUpdated: Date; // Added for sync
}

export interface StaffMember {
  id: string; 
  name: string;
  department?: string; 
  role: string; 
  email?: string;
  phone?: string;
  lastUpdated: Date; // Added for sync
}

export interface Grade {
  id: string; 
  name: string; 
  teacherInCharge?: string; 
  lastUpdated: Date; // Added for sync
}

export type FulfillmentType = 'Requisition' | 'Impromptu';

export interface Fulfillment {
  id: string; 
  itemId: string;
  itemName: string; 
  quantityIssued: number;
  issuedTo: {
    id: string;
    name: string;
    type: 'Staff' | 'Grade';
  };
  dateIssued: Date;
  issuedBy: string; 
  type: FulfillmentType;
  requisitionId?: string; 
  notes?: string;
  lastUpdated: Date; // Added for sync
}

export type PurchaseOrderStatus = 'Draft' | 'Pending Approval' | 'Approved' | 'Ordered' | 'Received' | 'Cancelled';

export interface PurchaseOrderItem {
  itemId?: string; 
  itemName: string; 
  description?: string; 
  unit?: string; 
  quantity: number;
}

export interface PurchaseOrder {
  id: string; 
  poNumber: string; 
  dateGenerated: Date;
  supplier?: string;
  items: PurchaseOrderItem[];
  status: PurchaseOrderStatus;
  notes?: string;
  createdBy: string;
  approvedBy?: string; 
  dateApproved?: Date;
  dateOrdered?: Date;
  dateReceived?: Date;
  dateCancelled?: Date;
  lastUpdated: Date; // Added for sync
}

// Audit Logging Types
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
  | 'DATA_SYNC_START' | 'DATA_SYNC_SUCCESS' | 'DATA_SYNC_FAILURE' 
  | 'UNKNOWN_ACTION'
  | 'API_ERROR'
  | 'VIEW_INVENTORY_PAGE' | 'VIEW_REQUISITION_LIST' | 'VIEW_FULFILLMENT_LOG' | 'VIEW_PO_LIST' | 'VIEW_REPORTS_PAGE' | 'VIEW_SETTINGS_PAGE' | 'VIEW_DASHBOARD' | 'VIEW_AUDIT_LOG_PAGE'
  | 'ADD_ITEM_FAILURE' | 'UPDATE_ITEM_FAILURE' | 'ADD_LOCATION_FAILURE' | 'DELETE_LOCATION_FAILURE' | 'UPDATE_LOCATION_FAILURE'
  | 'BATCH_DELETE_LOCATIONS_FAILURE' | 'EDIT_PO_NOT_ALLOWED' | 'RECEIVE_PO_ITEM_ADDED' | 'CREATE_PO_FAILURE' | 'UPDATE_PO_FAILURE' | 'BATCH_DELETE_POS_NO_ACTION'
  | 'EDIT_AMEND_REQUISITION_NOT_ALLOWED' | 'EDIT_REQUISITION_NOT_ALLOWED' | 'CREATE_REQUISITION_FAILURE' | 'UPDATE_REQUISITION_FAILURE' | 'AMEND_REQUISITION_FAILURE'
  | 'CREATE_FULFILLMENT_FAILURE' | 'PROCESS_REQUISITION_FULFILLMENT_FAILURE' | 'CREATE_IMPROMPTU_FULFILLMENT_FAILURE'
  | 'CALCULATE_SUMMARY_FAILURE' | 'LOAD_RECENT_ACTIVITY_FAILURE' | 'CALCULATE_FULFILLMENT_CHART_FAILURE'
  | 'IMPORT_ITEMS_SUCCESS' | 'IMPORT_ITEMS_FAILURE' | 'IMPORT_ITEMS_PARTIAL_FAILURE' | 'EXPORT_INVENTORY_CSV' | 'IMPORT_ITEM_MAPPED_UPDATE'
  | 'IMPORT_FULFILLMENTS_SUCCESS' | 'IMPORT_FULFILLMENTS_FAILURE';


export type AuditLogStatus = 'success' | 'failure' | 'pending' | 'info';

export interface AuditLogEntry {
  id?: string; // Made optional as DB will generate it
  timestamp: Date; 
  action: AuditLogActionType;
  details: string; 
  user: string; // Combined user identifier
  status: AuditLogStatus;
  targetId?: string; 
  previousState?: Record<string, any> | any[]; 
  newState?: Record<string, any> | any[];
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

// Types for data synchronization
export type SyncableCollection = 'items' | 'locations' | 'requisitions' | 'fulfillments' | 'purchaseOrders' | 'settings';

export interface AllLocalData {
    items: Item[];
    locations: StorageLocation[];
    requisitions: Requisition[];
    fulfillments: Fulfillment[];
    purchaseOrders: PurchaseOrder[];
    settings: { // Simplified settings structure for now
        categories: string[];
        units: string[];
        suppliers: string[];
        staffMembers: StaffMember[];
        grades: Grade[];
        lastUpdated: Date; // lastUpdated for the entire settings object
    };
}

export type AllCloudData = AllLocalData; // Assuming cloud structure matches local for simplicity

export interface LocalChange {
    type: 'create' | 'update' | 'delete'; // 'delete' might be complex to implement fully
    collection: SyncableCollection;
    id: string; // For updates/deletes
    data?: any; // For creates/updates
}

export interface CloudChange {
    type: 'create' | 'update' | 'delete';
    collection: SyncableCollection;
    id: string;
    data: any;
}

