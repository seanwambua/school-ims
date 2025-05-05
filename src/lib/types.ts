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
    type: 'Teacher' | 'Staff' | 'Grade'; // Specify requester type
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
    type: 'Teacher' | 'Staff' | 'Grade';
  };
  dateIssued: Date;
  issuedBy: string; // Staff ID of issuer
  type: IssueType;
  requisitionId?: string; // Link to requisition if applicable
  notes?: string;
}

export type PurchaseOrderStatus = 'Draft' | 'Pending Approval' | 'Approved' | 'Ordered' | 'Received' | 'Cancelled';

export interface PurchaseOrderItem {
  itemId: string;
  itemName: string; // For display
  quantity: number;
  unitPrice?: number; // Optional
}

export interface PurchaseOrder {
  id: string;
  poNumber: string; // Human-readable ID
  dateGenerated: Date;
  supplier?: string;
  items: PurchaseOrderItem[];
  status: PurchaseOrderStatus;
  totalAmount?: number; // Optional, calculated
  notes?: string;
  createdBy: string; // Staff ID
}
