
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Requisition, RequisitionItem, RequisitionStatus } from '@/lib/types';
import { generateId, getDisplayValue } from '@/lib/utils';
import type { RequisitionFormValues } from '@/lib/schemas';
import { encryptedLocalStorage } from '@/lib/encryptedStateStorage';

const requisitionDateFields = ['updatedAt', 'dateRequested', 'dateApproved', 'dateIssued'];

interface RequisitionState {
  requisitions: Requisition[];
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;

  fetchRequisitions: () => Promise<void>;
  addRequisition: (requisitionData: Omit<RequisitionFormValues, 'id'> & { items: Array<Omit<RequisitionItem, 'id' | 'requisitionId' | 'createdAt' | 'updatedAt'>> }) => Requisition | null;
  updateRequisitionStatus: (requisitionId: string, status: RequisitionStatus, adminUserId?: string) => boolean;
  batchUpdateRequisitionStatus: (requisitionIds: string[], status: RequisitionStatus, adminUserId?: string) => number;
  updateRequisition: (requisitionId: string, updatedData: RequisitionFormValues) => boolean;
  deleteRequisition: (requisitionId: string) => boolean;
  deleteMultipleRequisitions: (requisitionIds: string[]) => boolean;
  getRequisitionById: (requisitionId: string) => Requisition | undefined;
  getPendingRequisitionsCount: () => number;
  setRequisitions: (requisitions: Requisition[]) => void;
}

export const useRequisitionStore = create(
  persist<RequisitionState>(
    (set, get) => ({
      requisitions: [],
      isLoading: false,
      error: null,
      lastUpdated: null,

      fetchRequisitions: async () => {
        set({ isLoading: false, lastUpdated: new Date() });
      },

      addRequisition: (requisitionData) => {
        try {
          const now = new Date();
          const newRequisition: Requisition = {
            id: generateId('req'),
            requisitionNumber: `REQ-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
            requestedByType: requisitionData.requesterType,
            requestedByStaffId: requisitionData.requesterType === 'Staff' ? requisitionData.requesterId : null,
            requestedByGradeId: requisitionData.requesterType === 'Grade' ? requisitionData.requesterId : null,
            reason: requisitionData.reason || null,
            status: 'Pending',
            items: requisitionData.items.map(item => ({
                ...item,
                id: generateId('reqitem'),
                requisitionId: '', // Will be set once main req is created, or handle differently
                createdAt: now,
                updatedAt: now,
                quantityIssued: 0, // New requisitions have 0 issued
            })),
            userId: 'local-user', // Placeholder
            createdAt: now,
            updatedAt: now,
            dateRequested: now,
            dateApproved: null,
            dateIssued: null,
            approvedById: null,
            isAmended: false,
            // Ensure these are null or undefined if not set
            requestedByStaff: undefined, 
            requestedByGrade: undefined,
            approvedBy: undefined,
          };
           // Placeholder: In a real scenario, you'd fetch the staff/grade object
          if (newRequisition.requestedByType === 'Staff' && newRequisition.requestedByStaffId) {
            newRequisition.requestedByStaff = { id: newRequisition.requestedByStaffId, name: `Staff ${newRequisition.requestedByStaffId}`, role: 'Role', createdAt: now, updatedAt: now, userId: null };
          } else if (newRequisition.requestedByType === 'Grade' && newRequisition.requestedByGradeId) {
            newRequisition.requestedByGrade = { id: newRequisition.requestedByGradeId, name: `Grade ${newRequisition.requestedByGradeId}`, createdAt: now, updatedAt: now, studentEnrollment: null, teacherInCharge: null };
          }

          newRequisition.items.forEach(item => item.requisitionId = newRequisition.id);


          set((state) => ({
            requisitions: [...state.requisitions, newRequisition].sort((a,b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime()),
            lastUpdated: new Date(),
            error: null,
          }));
          return newRequisition;
        } catch (e) {
          console.error("Error adding requisition locally:", e);
          set({ error: "Failed to add requisition locally" });
          return null;
        }
      },

      updateRequisition: (requisitionId, updatedData) => {
        try {
          set(state => ({
            requisitions: state.requisitions.map(req =>
              req.id === requisitionId
                ? {
                    ...req,
                    requestedByType: updatedData.requesterType,
                    requestedByStaffId: updatedData.requesterType === 'Staff' ? updatedData.requesterId : null,
                    requestedByGradeId: updatedData.requesterType === 'Grade' ? updatedData.requesterId : null,
                    reason: updatedData.reason || null,
                    items: updatedData.items.map(item => ({
                        id: item.itemId || generateId('reqitem-upd'), // Use existing itemId if present, else generate
                        requisitionId: requisitionId,
                        inventoryItemId: item.itemId,
                        itemName: item.itemName,
                        itemDescription: item.itemDescription || null,
                        itemUnit: item.itemUnit || null,
                        quantityRequested: item.quantityRequested,
                        quantityIssued: req.items.find(ri => ri.itemName === item.itemName)?.quantityIssued || 0,
                        createdAt: req.items.find(ri => ri.itemName === item.itemName)?.createdAt || new Date(),
                        updatedAt: new Date(),
                    })),
                    status: 'Pending', // Reset to pending on amendment/edit
                    isAmended: req.status === 'Approved' ? true : req.isAmended, // Mark as amended if it was approved
                    dateApproved: null,
                    approvedById: null,
                    updatedAt: new Date(),
                  }
                : req
            ).sort((a,b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime()),
            lastUpdated: new Date(),
            error: null,
          }));
          return true;
        } catch (e) {
          console.error("Error updating requisition locally:", e);
          set({ error: "Failed to update requisition locally" });
          return false;
        }
      },

      updateRequisitionStatus: (requisitionId, status, adminUserId) => {
        try {
            set(state => ({
                requisitions: state.requisitions.map(req => {
                    if (req.id === requisitionId) {
                        const updatedReq: Requisition = { ...req, status, updatedAt: new Date() };
                        if (status === 'Approved') {
                            updatedReq.dateApproved = new Date();
                            updatedReq.approvedById = adminUserId || 'system-approved'; // Placeholder
                        } else if (status === 'Issued' || status === 'PartiallyIssued') {
                            if(!updatedReq.dateApproved) updatedReq.dateApproved = new Date();
                            if(!updatedReq.approvedById && adminUserId) updatedReq.approvedById = adminUserId;
                            updatedReq.dateIssued = new Date();
                        } else if (status === 'Rejected' || status === 'Pending') {
                            updatedReq.dateApproved = null;
                            updatedReq.approvedById = null;
                            updatedReq.dateIssued = null;
                        }
                        return updatedReq;
                    }
                    return req;
                }).sort((a,b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime()),
                lastUpdated: new Date(),
                error: null,
            }));
            return true;
        } catch (e) {
          console.error("Error updating requisition status locally:", e);
          set({ error: "Failed to update requisition status locally" });
          return false;
        }
      },

      batchUpdateRequisitionStatus: (requisitionIds, status, adminUserId) => {
        let successCount = 0;
        try {
            set(state => ({
                requisitions: state.requisitions.map(req => {
                    if (requisitionIds.includes(req.id)) {
                        successCount++;
                        const updatedReq: Requisition = { ...req, status, updatedAt: new Date() };
                         if (status === 'Approved') {
                            updatedReq.dateApproved = new Date();
                            updatedReq.approvedById = adminUserId || 'system-approved';
                        } else if (status === 'Issued' || status === 'PartiallyIssued') {
                            if(!updatedReq.dateApproved) updatedReq.dateApproved = new Date();
                             if(!updatedReq.approvedById && adminUserId) updatedReq.approvedById = adminUserId;
                            updatedReq.dateIssued = new Date();
                        } else if (status === 'Rejected' || status === 'Pending') {
                            updatedReq.dateApproved = null;
                            updatedReq.approvedById = null;
                            updatedReq.dateIssued = null;
                        }
                        return updatedReq;
                    }
                    return req;
                }).sort((a,b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime()),
                lastUpdated: new Date(),
                error: null,
            }));
        } catch (e) {
            console.error("Error batch updating requisition statuses locally:", e);
            set({ error: "Failed to batch update requisition statuses locally" });
        }
        return successCount;
      },

      deleteRequisition: (requisitionId) => {
         try {
            set(state => ({
                requisitions: state.requisitions.filter(req => req.id !== requisitionId),
                lastUpdated: new Date(),
                error: null,
            }));
            return true;
        } catch (e) {
          console.error("Error deleting requisition locally:", e);
          set({ error: "Failed to delete requisition locally" });
          return false;
        }
      },

      deleteMultipleRequisitions: (requisitionIds) => {
        try {
            set(state => ({
                requisitions: state.requisitions.filter(req => !requisitionIds.includes(req.id)),
                lastUpdated: new Date(),
                error: null,
            }));
            return true;
        } catch (e) {
          console.error("Error deleting multiple requisitions locally:", e);
          set({ error: "Failed to delete multiple requisitions locally" });
          return false;
        }
      },

      getRequisitionById: (requisitionId: string): Requisition | undefined => {
        return get().requisitions.find(req => req.id === requisitionId);
      },
      getPendingRequisitionsCount: () => {
        return get().requisitions.filter(req => {
            const status = getDisplayValue(req.status) as RequisitionStatus;
            return status === 'Pending' || status === 'Approved';
        }).length;
      },
      setRequisitions: (requisitions) => set({
          requisitions: requisitions.sort((a,b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime()),
          isLoading: false,
          error: null,
          lastUpdated: new Date()
      }),
    }),
    {
      name: 'requisition-storage',
      storage: createJSONStorage(() => encryptedLocalStorage, {
        replacer: (key, value) => {
          if (requisitionDateFields.includes(key) && value instanceof Date) {
            return value.toISOString();
          }
          if (key === 'requisitions' && Array.isArray(value)) {
            return value.map(req => {
              const serializedReq = { ...req };
              requisitionDateFields.forEach(dateKey => {
                if (req[dateKey] instanceof Date) {
                  serializedReq[dateKey] = req[dateKey].toISOString();
                }
              });
              // Ensure items are serialized correctly
              if (Array.isArray(req.items)) {
                serializedReq.items = req.items.map((item: any) => ({
                  ...item,
                  createdAt: item.createdAt instanceof Date ? item.createdAt.toISOString() : item.createdAt,
                  updatedAt: item.updatedAt instanceof Date ? item.updatedAt.toISOString() : item.updatedAt,
                }));
              }
              return serializedReq;
            });
          }
          return value;
        },
        reviver: (key, value) => {
          if (requisitionDateFields.includes(key) && typeof value === 'string') {
            const d = new Date(value);
            if (!isNaN(d.getTime())) return d;
            if (value === null || value === undefined) return undefined;
          }
          if (key === 'requisitions' && Array.isArray(value)) {
            return value.map((req: any) => {
              const revivedReq = { ...req };
              requisitionDateFields.forEach(dateKey => {
                 if (req[dateKey] && typeof req[dateKey] === 'string') {
                    const d = new Date(req[dateKey]);
                    if (!isNaN(d.getTime())) revivedReq[dateKey] = d;
                    else if (req[dateKey] === null || req[dateKey] === undefined) revivedReq[dateKey] = undefined;
                    else revivedReq[dateKey] = new Date(0); // Default for critical dates like dateRequested
                } else if (!req[dateKey] && (dateKey === 'dateApproved' || dateKey === 'dateIssued')) {
                     revivedReq[dateKey] = undefined; // Optional dates can be undefined
                } else if (!req[dateKey]) { // Default for required dates
                    revivedReq[dateKey] = new Date(0);
                }
              });
               // Ensure items are revived correctly
              if (Array.isArray(req.items)) {
                revivedReq.items = req.items.map((item: any) => ({
                  ...item,
                  createdAt: item.createdAt && typeof item.createdAt === 'string' ? new Date(item.createdAt) : new Date(0),
                  updatedAt: item.updatedAt && typeof item.updatedAt === 'string' ? new Date(item.updatedAt) : new Date(0),
                }));
              }
              return revivedReq;
            });
          }
          return value;
        },
      }),
      version: 3, // Incremented
      migrate: (persistedState: unknown, version: number) => {
        console.log(`Migrating requisition-storage from version ${version}`);
        return persistedState as RequisitionState;
      },
    }
  )
);

if (typeof window !== 'undefined') {
  useRequisitionStore.getState().fetchRequisitions();
}
