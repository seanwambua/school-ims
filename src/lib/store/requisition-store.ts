
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Requisition, RequisitionItem, RequisitionStatus } from '@/lib/types';

// Mock data from requisitions/page.tsx
const initialMockRequisitions: Requisition[] = [];
// Array.from({ length: 35 }, (_, i) => {
//     const statuses: RequisitionStatus[] = ['Pending', 'Approved', 'Issued', 'Rejected', 'Partially Issued'];
//     const status = statuses[i % statuses.length];
//     const requesterTypes: ('Teacher' | 'Staff' | 'Grade')[] = ['Teacher', 'Staff', 'Grade'];
//     const requesterType = requesterTypes[i % requesterTypes.length];
//     const requesterName = requesterType === 'Grade' ? `Grade ${i % 5 + 1}` : requesterType === 'Teacher' ? `Teacher ${String.fromCharCode(65 + i % 10)}` : `Staff Member ${i+1}`;

//     const dateRequested = new Date(Date.now() - Math.random() * 60 * 24 * 60 * 60 * 1000);
//     let dateApproved: Date | undefined = undefined;
//     let dateIssued: Date | undefined = undefined;

//     if (status === 'Approved' || status === 'Issued' || status === 'Partially Issued') {
//         dateApproved = new Date(dateRequested.getTime() + Math.random() * 10 * 24 * 60 * 60 * 1000);
//     }
//     if (status === 'Issued' && dateApproved) {
//         dateIssued = new Date(dateApproved.getTime() + Math.random() * 5 * 24 * 60 * 60 * 1000);
//     }
//      if (status === 'Partially Issued' && dateApproved) {
//         dateIssued = new Date(dateApproved.getTime() + Math.random() * 5 * 24 * 60 * 60 * 1000); // Partial issue also has a date
//     }


//     return {
//         id: `req-${String(i + 1).padStart(3, '0')}`,
//         requisitionNumber: `REQ-${String(i + 1).padStart(4, '0')}`,
//         requestedBy: {
//             id: `${requesterType.toLowerCase()}-${i+1}`, // Ensure this ID can be resolved from settingsStore
//             name: requesterName,
//             type: requesterType,
//         },
//         dateRequested,
//         items: [
//             { itemId: `item-${String(i % 10 + 1).padStart(3, '0')}`, itemName: `Item ${i % 10 + 1}`, quantityRequested: Math.floor(Math.random() * 50) + 5 },
//             ...(i % 3 === 0 ? [{ itemId: `item-${String(i % 10 + 2).padStart(3, '0')}`, itemName: `Item ${i % 10 + 2}`, quantityRequested: Math.floor(Math.random() * 20) + 1 }] : [])
//         ],
//         status: status,
//         dateApproved,
//         dateIssued,
//         approvedBy: status === 'Approved' || status === 'Issued' || status === 'Partially Issued' ? 'staff-admin-mock' : undefined, // Mock admin approval
//     };
// });


interface RequisitionState {
  requisitions: Requisition[];
  addRequisition: (requisitionData: Omit<Requisition, 'id' | 'requisitionNumber' | 'dateRequested' | 'status'>) => Requisition;
  updateRequisitionStatus: (requisitionId: string, status: RequisitionStatus, adminId?: string) => void;
  updateRequisition: (updatedRequisition: Requisition) => void;
  deleteRequisition: (requisitionId: string) => void;
  getRequisitionById: (requisitionId: string) => Requisition | undefined;
}

export const useRequisitionStore = create(
  persist<RequisitionState>(
    (set, get) => ({
      requisitions: initialMockRequisitions,

      addRequisition: (requisitionData) => {
        const newRequisition: Requisition = {
          ...requisitionData,
          id: `req-${Date.now()}`,
          requisitionNumber: `REQ-${Date.now().toString().slice(-6)}`,
          dateRequested: new Date(),
          status: 'Pending',
        };
        set((state) => ({ requisitions: [newRequisition, ...state.requisitions].sort((a,b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime()) }));
        return newRequisition;
      },
      
      updateRequisition: (updatedRequisition) => {
        set((state) => ({
          requisitions: state.requisitions.map((req) =>
            req.id === updatedRequisition.id ? { ...updatedRequisition, dateRequested: new Date(updatedRequisition.dateRequested) } : req // Ensure date is Date object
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
      
      getRequisitionById: (requisitionId: string) => {
        const req = get().requisitions.find(req => req.id === requisitionId);
        if (req) {
          return {
            ...req,
            dateRequested: new Date(req.dateRequested),
            dateApproved: req.dateApproved ? new Date(req.dateApproved) : undefined,
            dateIssued: req.dateIssued ? new Date(req.dateIssued) : undefined,
          };
        }
        return undefined;
      }
    }),
    {
      name: 'requisition-storage',
      storage: createJSONStorage(() => localStorage),
      // Custom serialization/deserialization for Date objects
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
