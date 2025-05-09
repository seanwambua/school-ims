

export interface Item {
  id: string;
  name: string;
  description?: string; // Make optional
  category: string; // e.g., Stationery, Cleaning Supplies, IT Equipment
  quantity: number;
  unit: string; // e.g., pieces, boxes, reams, liters
  reorderPoint: number;
  supplier?: string; // Make optional
  location?: string; // Add location field (e.g., Store A, Shelf B-3)
  lastUpdated: Date;
}

export interface StorageLocation {
    id: string;
    name: string;
    description?: string;
}


export type RequisitionStatus = 'Pending' | 'Approved' | 'Rejected' | 'Issued' | 'Partially Issued';

export interface RequisitionItem {
  itemId?: string; // ID of an existing inventory item. If undefined, it's a new item request.
  itemName: string; // Name of the item (either from inventory for existing, or user-input for new)
  itemDescription?: string; // Optional description, primarily for new item requests
  itemUnit?: string; // Optional unit, primarily for new item requests
  quantityRequested: number;
  quantityIssued?: number; // Track issued quantity for partial issues
}

export interface Requisition {
  id: string;
  requisitionNumber: string; // Human-readable ID
  requestedBy: {
    id: string;
    name: string;
    type: 'Staff' | 'Grade'; // Specify requester type
  };
  dateRequested: Date;
  items: RequisitionItem[];
  status: RequisitionStatus;
  reason?: string;
  approvedBy?: string; // Staff ID of approver
  dateApproved?: Date;
  dateIssued?: Date; // Date fully issued
  notes?: string;
}

export interface StaffMember {
  id: string;
  name: string;
  department?: string; // e.g., Teaching, Admin, Maintenance
  role: string; // e.g., Teacher, Secretary, Janitor
  email?: string;
  phone?: string;
}

export interface Grade {
  id: string;
  name: string; // e.g., Grade 1, Grade 5A
  teacherInCharge?: string; // Staff ID
}

export type FulfillmentType = 'Requisition' | 'Impromptu';

export interface Fulfillment {
  id: string;
  itemId: string;
  itemName: string; // For display
  quantityIssued: number;
  issuedTo: {
    id: string;
    name: string;
    type: 'Staff' | 'Grade';
  };
  dateIssued: Date;
  issuedBy: string; // Staff ID of issuer
  type: FulfillmentType;
  requisitionId?: string; // Link to requisition if applicable
  notes?: string;
}

export type PurchaseOrderStatus = 'Draft' | 'Pending Approval' | 'Approved' | 'Ordered' | 'Received' | 'Cancelled';

export interface PurchaseOrderItem {
  itemId?: string; // Optional if it's a newly typed item not yet in inventory
  itemName: string; // Name of the item, either from inventory or typed
  description?: string; 
  unit?: string; // Unit for the purchase order item
  quantity: number;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string; // Human-readable ID
  dateGenerated: Date;
  supplier?: string;
  items: PurchaseOrderItem[];
  status: PurchaseOrderStatus;
  notes?: string;
  createdBy: string; // Staff ID
}

// Audit Logging Types
export type AuditLogActionType = 
  | 'ADD_ITEM' | 'UPDATE_ITEM' | 'DELETE_ITEM' | 'BATCH_DELETE_ITEMS'
  | 'ADD_LOCATION' | 'UPDATE_LOCATION' | 'DELETE_LOCATION' | 'BATCH_DELETE_LOCATIONS'
  | 'ADD_STAFF' | 'UPDATE_STAFF' | 'DELETE_STAFF'
  | 'ADD_GRADE' | 'UPDATE_GRADE' | 'DELETE_GRADE'
  | 'ADD_CATEGORY' | 'UPDATE_CATEGORY' | 'DELETE_CATEGORY'
  | 'ADD_UNIT' | 'UPDATE_UNIT' | 'DELETE_UNIT'
  | 'ADD_SUPPLIER' | 'UPDATE_SUPPLIER' | 'DELETE_SUPPLIER'
  | 'CREATE_REQUISITION' | 'UPDATE_REQUISITION' | 'APPROVE_REQUISITION' | 'REJECT_REQUISITION' | 'DELETE_REQUISITION' | 'BATCH_DELETE_REQUISITIONS'
  | 'CREATE_FULFILLMENT' | 'DELETE_FULFILLMENT' | 'BATCH_DELETE_FULFILLMENTS'
  | 'PROCESS_REQUISITION_FULFILLMENT' | 'CREATE_IMPROMPTU_FULFILLMENT'
  | 'CREATE_PO' | 'UPDATE_PO' | 'APPROVE_PO' | 'ORDER_PO' | 'RECEIVE_PO' | 'CANCEL_PO' | 'DELETE_PO' | 'BATCH_DELETE_POS'
  | 'LOGIN_SUCCESS' | 'LOGIN_FAILURE' | 'LOGOUT'
  | 'SETTINGS_UPDATE' // Generic for other settings changes
  | 'UNKNOWN_ACTION'
  | 'API_ERROR'
  | 'VIEW_INVENTORY_PAGE' | 'VIEW_REQUISITION_LIST' | 'VIEW_FULFILLMENT_LOG' | 'VIEW_PO_LIST' | 'VIEW_REPORTS_PAGE' | 'VIEW_SETTINGS_PAGE' | 'VIEW_DASHBOARD'
  | 'ADD_ITEM_FAILURE' | 'UPDATE_ITEM_FAILURE' | 'ADD_LOCATION_FAILURE' | 'DELETE_LOCATION_FAILURE' | 'UPDATE_LOCATION_FAILURE'
  | 'BATCH_DELETE_LOCATIONS_FAILURE' | 'EDIT_PO_NOT_ALLOWED' | 'RECEIVE_PO_ITEM_ADDED' | 'CREATE_PO_FAILURE' | 'UPDATE_PO_FAILURE' | 'BATCH_DELETE_POS_NO_ACTION'
  | 'EDIT_REQUISITION_NOT_ALLOWED' | 'CREATE_REQUISITION_FAILURE' | 'UPDATE_REQUISITION_FAILURE'
  | 'CREATE_FULFILLMENT_FAILURE' | 'PROCESS_REQUISITION_FULFILLMENT_FAILURE' | 'CREATE_IMPROMPTU_FULFILLMENT_FAILURE'
  | 'CALCULATE_SUMMARY_FAILURE' | 'LOAD_RECENT_ACTIVITY_FAILURE' | 'CALCULATE_FULFILLMENT_CHART_FAILURE';

export type AuditLogStatus = 'success' | 'failure' | 'pending' | 'info';

export interface AuditLogEntry {
  id: string;
  timestamp: Date;
  action: AuditLogActionType;
  details: string; // e.g., "Added item 'Microscope Slides' (ID: item-123)" or "Error: Insufficient stock for item X"
  user: string; // For now, can be a mocked user like "Admin User" or "System"
  status: AuditLogStatus;
  targetId?: string; // Optional ID of the entity being acted upon (e.g., item.id, requisition.id)
  previousState?: Record<string, any> | any[]; 
  newState?: Record<string, any> | any[];
}



