
import { create } from 'zustand';
import type { Requisition, RequisitionItem, RequisitionStatus } from '@/lib/types';

// Mock data from requisitions/page.tsx
const initialMockRequisitions: Requisition[] = Array.from({ length: 35 }, (_, i) => {
    const statuses: RequisitionStatus[] = ['Pending', 'Approved', 'Issued', 'Rejected', 'Partially Issued'];
    const status = statuses[i % statuses.length];
    const requesterTypes: ('Teacher' | 'Staff' | 'Grade')[] = ['Teacher', 'Staff', 'Grade'];
    const requesterType = requesterTypes[i % requesterTypes.length];
    const requesterName = requesterType === 'Grade' ? `Grade ${i % 5 + 1}` : requesterType === 'Teacher' ? `Teacher ${String.fromCharCode(65 + i % 10)}` : `Staff Member ${i+1}`;

    return {
        id: `req-${String(i + 1).padStart(3, '0')}`,
        requisitionNumber: `REQ-${String(i + 1).padStart(4, '0')}`,
        requestedBy: {
            id: `${requesterType.toLowerCase()}-${i+1}`, // Ensure this ID can be resolved from settingsStore
            name: requesterName,
            type: requesterType,
        },
        dateRequested: new Date(Date.now() - Math.random() * 60 * 24 * 60 * 60 * 1000),
        items: [
            { itemId: `item-${String(i % 10 + 1).padStart(3, '0')}`, itemName: `Item ${i % 10 + 1}`, quantityRequested: Math.floor(Math.random() * 50) + 5 },
            ...(i % 3 === 0 ? [{ itemId: `item-${String(i % 10 + 2).padStart(3, '0')}`, itemName: `Item ${i % 10 + 2}`, quantityRequested: Math.floor(Math.random() * 20) + 1 }] : [])
        ],
        status: status,
        dateApproved: status === 'Approved' || status === 'Issued' || status === 'Partially Issued' ? new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000) : undefined,
        dateIssued: status === 'Issued' ? new Date(Date.now() - Math.random() * 15 * 24 * 60 * 60 * 1000) : undefined,
        approvedBy: status === 'Approved' || status === 'Issued' || status === 'Partially Issued' ? 'staff-admin' : undefined, // Mock admin approval
    };
});


interface RequisitionState {
  requisitions: Requisition[];
  addRequisition: (requisitionData: Omit<Requisition, 'id' | 'requisitionNumber' | 'dateRequested' | 'status'>) => Requisition;
  updateRequisitionStatus: (requisitionId: string, status: RequisitionStatus, adminId?: string) => void;
  deleteRequisition: (requisitionId: string) => void;
  getRequisitionById: (requisitionId: string) => Requisition | undefined;
}

export const useRequisitionStore = create<RequisitionState>((set, get) => ({
  requisitions: initialMockRequisitions,

  addRequisition: (requisitionData) => {
    const newRequisition: Requisition = {
      ...requisitionData,
      id: `req-${Date.now()}`,
      requisitionNumber: `REQ-${Date.now().toString().slice(-6)}`,
      dateRequested: new Date(),
      status: 'Pending',
    };
    set((state) => ({ requisitions: [newRequisition, ...state.requisitions] }));
    return newRequisition;
  },

  updateRequisitionStatus: (requisitionId, status, adminId) => {
    set((state) => ({
      requisitions: state.requisitions.map((req) =>
        req.id === requisitionId
          ? {
              ...req,
              status,
              dateApproved: (status === 'Approved' || status === 'Issued' || status === 'Partially Issued') && !req.dateApproved ? new Date() : req.dateApproved,
              approvedBy: (status === 'Approved' || status === 'Issued' || status === 'Partially Issued') && adminId ? adminId : req.approvedBy,
              dateIssued: (status === 'Issued' || status === 'Partially Issued') && !req.dateIssued ? new Date() : req.dateIssued,
            }
          : req
      ),
    }));
  },

  deleteRequisition: (requisitionId) => {
    set((state) => ({
      requisitions: state.requisitions.filter((req) => req.id !== requisitionId),
    }));
  },
  
  getRequisitionById: (requisitionId: string) => {
    return get().requisitions.find(req => req.id === requisitionId);
  }
}));
