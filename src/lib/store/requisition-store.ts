
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Requisition, RequisitionItem, RequisitionStatus } from '@/lib/types';
import { generateId } from '@/lib/utils';

const initialMockRequisitions: Requisition[] = [];


interface RequisitionState {
  requisitions: Requisition[];
  addRequisition: (requisitionData: Omit<Requisition, 'id' | 'requisitionNumber' | 'dateRequested' | 'status'>) => Requisition;
  updateRequisitionStatus: (requisitionId: string, status: RequisitionStatus, adminId?: string) => void;
  updateRequisition: (updatedRequisitionData: Omit<Requisition, 'totalAmount' | 'dateRequested' | 'requisitionNumber'> & { id: string }) => void; // Adjusted for partial update
  deleteRequisition: (requisitionId: string) => void;
  deleteMultipleRequisitions: (requisitionIds: string[]) => void; 
  getRequisitionById: (requisitionId: string) => Requisition | undefined;
  getPendingRequisitionsCount: () => number;
}

export const useRequisitionStore = create(
  persist<RequisitionState>(
    (set, get) => ({
      requisitions: initialMockRequisitions,

      addRequisition: (requisitionData) => {
        const newRequisition: Requisition = {
          ...requisitionData,
          id: generateId('req'),
          requisitionNumber: `REQ-${generateId('').split('-')[1]}`, // Use part of generated ID for user-facing number
          dateRequested: new Date(),
          status: 'Pending',
        };
        set((state) => ({ requisitions: [newRequisition, ...state.requisitions].sort((a,b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime()) }));
        return newRequisition;
      },
      
      updateRequisition: (updatedRequisitionData) => {
        const reqToUpdate = get().requisitions.find(r => r.id === updatedRequisitionData.id);
        if (!reqToUpdate) return;
        
        const updatedReq: Requisition = {
          ...reqToUpdate, // Spread existing requisition
          ...updatedRequisitionData, // Spread updates (this will override fields like items, requestedBy, reason, status)
          dateRequested: new Date(reqToUpdate.dateRequested), // Preserve original request date or update if needed
                                                               // dateApproved, approvedBy, dateIssued are also preserved unless explicitly changed
        };

        set((state) => ({
          requisitions: state.requisitions.map((req) =>
            req.id === updatedReq.id ? updatedReq : req 
          ).sort((a,b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime()),
        }));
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
          ).sort((a,b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime()),
        }));
      },

      deleteRequisition: (requisitionId) => {
        set((state) => ({
          requisitions: state.requisitions.filter((req) => req.id !== requisitionId),
        }));
      },

      deleteMultipleRequisitions: (requisitionIds: string[]) => {
        set((state) => ({
          requisitions: state.requisitions.filter((req) => !requisitionIds.includes(req.id)),
        }));
      },
      
      getRequisitionById: (requisitionId: string): Requisition | undefined => {
        const requisition = get().requisitions.find(req => req.id === requisitionId);
        // Ensure dates are Date objects if they exist
        return requisition ? { 
          ...requisition,
          dateRequested: new Date(requisition.dateRequested),
          dateApproved: requisition.dateApproved ? new Date(requisition.dateApproved) : undefined,
          dateIssued: requisition.dateIssued ? new Date(requisition.dateIssued) : undefined,
         } : undefined;
      },
      getPendingRequisitionsCount: () => {
        return get().requisitions.filter(req => req.status === 'Pending' || req.status === 'Approved').length;
      }
    }),
    {
      name: 'requisition-storage',
      storage: createJSONStorage(() => localStorage),
      serialize: (data) => {
        return JSON.stringify({
          ...data,
          state: {
            ...data.state,
            requisitions: data.state.requisitions.map(req => ({
              ...req,
              dateRequested: req.dateRequested instanceof Date ? req.dateRequested.toISOString() : req.dateRequested,
              dateApproved: req.dateApproved instanceof Date ? req.dateApproved.toISOString() : req.dateApproved,
              dateIssued: req.dateIssued instanceof Date ? req.dateIssued.toISOString() : req.dateIssued,
            })),
          },
        });
      },
      deserialize: (str) => {
        const data = JSON.parse(str);
        return {
          ...data,
          state: {
            ...data.state,
            requisitions: data.state.requisitions.map((req: Requisition & { dateRequested: string, dateApproved?: string, dateIssued?: string }) => ({
              ...req,
              dateRequested: new Date(req.dateRequested),
              dateApproved: req.dateApproved ? new Date(req.dateApproved) : undefined,
              dateIssued: req.dateIssued ? new Date(req.dateIssued) : undefined,
            })),
          },
        };
      },
    }
  )
);
