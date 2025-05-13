
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Requisition, RequisitionItem, RequisitionStatus } from '@/lib/types';
import { generateId } from '@/lib/utils';

const initialMockRequisitions: Requisition[] = [];


interface RequisitionState {
  requisitions: Requisition[];
  addRequisition: (requisitionData: Omit<Requisition, 'id' | 'requisitionNumber' | 'dateRequested' | 'status'>) => Requisition;
  updateRequisitionStatus: (requisitionId: string, status: RequisitionStatus, adminId?: string) => void;
  updateRequisition: (updatedRequisitionData: Omit<Requisition, 'totalAmount' | 'dateRequested' | 'requisitionNumber'> & { id: string }) => void; 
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
          requisitionNumber: `REQ-${generateId('').split('-')[1]}`, 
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
          ...reqToUpdate, 
          ...updatedRequisitionData, 
          // Preserve original request date unless explicitly changed in updatedRequisitionData
          dateRequested: updatedRequisitionData.dateRequested ? new Date(updatedRequisitionData.dateRequested) : new Date(reqToUpdate.dateRequested),
          // If status is reset to Pending (e.g., after edit), clear approval/issue dates
          dateApproved: updatedRequisitionData.status === 'Pending' ? undefined : (updatedRequisitionData.dateApproved ? new Date(updatedRequisitionData.dateApproved) : reqToUpdate.dateApproved),
          approvedBy: updatedRequisitionData.status === 'Pending' ? undefined : (updatedRequisitionData.approvedBy || reqToUpdate.approvedBy),
          dateIssued: updatedRequisitionData.status === 'Pending' ? undefined : (updatedRequisitionData.dateIssued ? new Date(updatedRequisitionData.dateIssued) : reqToUpdate.dateIssued),
        };

        set((state) => ({
          requisitions: state.requisitions.map((req) =>
            req.id === updatedReq.id ? updatedReq : req 
          ).sort((a,b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime()),
        }));
      },

      updateRequisitionStatus: (requisitionId, status, adminId) => {
        set((state) => ({
          requisitions: state.requisitions.map((req) => {
            if (req.id === requisitionId) {
              const updatedReq = { ...req, status };
              if (status === 'Approved' && !req.dateApproved) {
                updatedReq.dateApproved = new Date();
                if (adminId) updatedReq.approvedBy = adminId;
              }
              if ((status === 'Issued' || status === 'Partially Issued') && !req.dateIssued) {
                 // Ensure dateApproved is set if moving to Issued/Partially Issued from an earlier state
                if(!updatedReq.dateApproved) updatedReq.dateApproved = new Date(); 
                if(adminId && !updatedReq.approvedBy) updatedReq.approvedBy = adminId;
                updatedReq.dateIssued = new Date();
              }
              if (status === 'Rejected' || status === 'Pending') { // Resetting
                updatedReq.dateApproved = undefined;
                updatedReq.approvedBy = undefined;
                updatedReq.dateIssued = undefined;
              }
              return updatedReq;
            }
            return req;
          }).sort((a,b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime()),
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
        const state = data.state || {};
        return {
          ...data,
          state: {
            ...state,
            requisitions: Array.isArray(state.requisitions) ? state.requisitions.map((req: Requisition & { dateRequested: string | Date, dateApproved?: string | Date, dateIssued?: string | Date }) => ({
              ...req,
              dateRequested: new Date(req.dateRequested),
              dateApproved: req.dateApproved ? new Date(req.dateApproved) : undefined,
              dateIssued: req.dateIssued ? new Date(req.dateIssued) : undefined,
            })) : initialMockRequisitions,
          },
        };
      },
    }
  )
);
