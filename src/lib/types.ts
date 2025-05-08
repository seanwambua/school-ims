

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
  itemId: string;
  itemName: string; // For display purposes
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

export type IssueType = 'Requisition' | 'Impromptu';

export interface Issue {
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
  type: IssueType;
  requisitionId?: string; // Link to requisition if applicable
  notes?: string;
}

export type PurchaseOrderStatus = 'Draft' | 'Pending Approval' | 'Approved' | 'Ordered' | 'Received' | 'Cancelled';

export interface PurchaseOrderItem {
  itemId?: string; // Optional if it's a newly typed item not yet in inventory
  itemName: string; // Name of the item, either from inventory or typed
  description?: string; // New field
  quantity: number;
  // unitPrice is removed
}

export interface PurchaseOrder {
  id: string;
  poNumber: string; // Human-readable ID
  dateGenerated: Date;
  supplier?: string;
  items: PurchaseOrderItem[];
  status: PurchaseOrderStatus;
  // totalAmount is removed as unitPrice is removed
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
  | 'CREATE_ISSUANCE' | 'DELETE_ISSUANCE' | 'BATCH_DELETE_ISSUANCES'
  | 'CREATE_PO' | 'UPDATE_PO' | 'APPROVE_PO' | 'ORDER_PO' | 'RECEIVE_PO' | 'CANCEL_PO' | 'DELETE_PO' | 'BATCH_DELETE_POS'
  | 'LOGIN_SUCCESS' | 'LOGIN_FAILURE' | 'LOGOUT'
  | 'SETTINGS_UPDATE' // Generic for other settings changes
  | 'UNKNOWN_ACTION'
  | 'API_ERROR'; // For generic API errors

export type AuditLogStatus = 'success' | 'failure' | 'pending' | 'info';

export interface AuditLogEntry {
  id: string;
  timestamp: Date;
  action: AuditLogActionType;
  details: string; // e.g., "Added item 'Microscope Slides' (ID: item-123)" or "Error: Insufficient stock for item X"
  user: string; // For now, can be a mocked user like "Admin User" or "System"
  status: AuditLogStatus;
  targetId?: string; // Optional ID of the entity being acted upon (e.g., item.id, requisition.id)
  previousState?: Record<string, any>; // Optional: for update actions, store relevant old values
  newState?: Record<string, any>; // Optional: for update actions, store relevant new values
}
