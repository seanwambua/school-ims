
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Requisition, RequisitionItem, RequisitionStatus } from '@/lib/types';
import { generateId } from '@/lib/utils';
import { useInventoryStore } from './inventory-store'; 
import { encryptedLocalStorage } from '@/lib/encryptedStateStorage';

const initialMockRequisitions: Requisition[] = [];

interface RequisitionState {
  requisitions: Requisition[];
  lastUpdated: Date;
  addRequisition: (requisitionData: Omit<Requisition, 'id' | 'requisitionNumber' | 'dateRequested' | 'status' | 'isAmended' | 'lastUpdated'>) => Requisition;
  updateRequisitionStatus: (requisitionId: string, status: RequisitionStatus, adminId?: string) => void;
  batchUpdateRequisitionStatus: (requisitionIds: string[], status: RequisitionStatus, adminId?: string) => number; 
  updateRequisition: (updatedRequisitionData: Omit<Requisition, 'totalAmount' | 'dateRequested' | 'requisitionNumber' | 'isAmended' | 'lastUpdated'> & { id: string }) => void; 
  deleteRequisition: (requisitionId: string) => void;
  deleteMultipleRequisitions: (requisitionIds: string[]) => void; 
  getRequisitionById: (requisitionId: string) => Requisition | undefined;
  getPendingRequisitionsCount: () => number;
  setRequisitions: (requisitions: Requisition[]) => void;
}

const consolidateRequisitionItems = (items: RequisitionItem[]): RequisitionItem[] => {
  const itemMap = new Map<string, RequisitionItem>();

  for (const item of items) {
    const key = item.itemId 
                ? `id-${item.itemId}` 
                : `name-${(item.itemName || '').toLowerCase().trim()}`;

    if (!item.itemName && !item.itemId) continue; 

    if (itemMap.has(key)) {
      const existingItem = itemMap.get(key)!;
      existingItem.quantityRequested += item.quantityRequested;
      
      if (!existingItem.itemId && item.itemId) {
        existingItem.itemId = item.itemId;
        const invItem = useInventoryStore.getState().getItemById(item.itemId);
        if (invItem) {
            existingItem.itemName = invItem.name; 
            existingItem.itemDescription = item.itemDescription || invItem.description || existingItem.itemDescription;
            existingItem.itemUnit = item.itemUnit || invItem.unit || existingItem.itemUnit;
        }
      } else if (existingItem.itemId && item.itemId && existingItem.itemId === item.itemId) {
        const invItem = useInventoryStore.getState().getItemById(item.itemId);
         if (invItem) {
            existingItem.itemName = invItem.name;
            existingItem.itemDescription = item.itemDescription || invItem.description || existingItem.itemDescription;
            existingItem.itemUnit = item.itemUnit || invItem.unit || existingItem.itemUnit;
        }
      }
    } else {
      if (!item.itemId && (!item.itemName || item.itemName.trim() === "")) {
        console.warn("Skipping item with empty name during consolidation.");
        continue;
      }

      let resolvedItemId = item.itemId;
      let resolvedItemName = item.itemName;
      let resolvedDescription = item.itemDescription;
      let resolvedUnit = item.itemUnit;

      if (!resolvedItemId && item.itemName) {
        const invItemByName = useInventoryStore.getState().items.find(
          inv => inv.name.toLowerCase() === item.itemName.toLowerCase().trim()
        );
        if (invItemByName) {
          resolvedItemId = invItemByName.id;
          resolvedItemName = invItemByName.name; 
          resolvedDescription = item.itemDescription || invItemByName.description;
          resolvedUnit = item.itemUnit || invItemByName.unit;
        }
      }
      
      itemMap.set(key, {
        itemId: resolvedItemId,
        itemName: resolvedItemName,
        itemDescription: resolvedDescription,
        itemUnit: resolvedUnit,
        quantityRequested: item.quantityRequested,
        quantityIssued: 0, 
      });
    }
  }
  return Array.from(itemMap.values());
};

const requisitionDateFields = ['lastUpdated', 'dateRequested', 'dateApproved', 'dateIssued'];

export const useRequisitionStore = create(
  persist<RequisitionState>(
    (set, get) => ({
      requisitions: initialMockRequisitions,
      lastUpdated: new Date(0),

      addRequisition: (requisitionData) => {
        const consolidatedItems = consolidateRequisitionItems(requisitionData.items);
        if (consolidatedItems.length === 0) {
            throw new Error("Requisition must contain at least one valid item after consolidation.");
        }

        const newRequisition: Requisition = {
          ...requisitionData,
          id: generateId('req'),
          requisitionNumber: `REQ-${generateId('').split('-')[1]}`, 
          dateRequested: new Date(),
          status: 'Pending',
          items: consolidatedItems,
          isAmended: false,
          lastUpdated: new Date(), 
        };
        set((state) => ({ requisitions: [newRequisition, ...state.requisitions].sort((a,b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime()), lastUpdated: new Date() }));
        return newRequisition;
      },
      
      updateRequisition: (updatedRequisitionData) => {
        const reqToUpdate = get().requisitions.find(r => r.id === updatedRequisitionData.id);
        if (!reqToUpdate) return;
        
        const consolidatedItems = consolidateRequisitionItems(updatedRequisitionData.items);
         if (consolidatedItems.length === 0) {
            throw new Error("Updated requisition must contain at least one valid item after consolidation.");
        }
        
        const wasApproved = reqToUpdate.status === 'Approved';

        const updatedReq: Requisition = {
          ...reqToUpdate, 
          ...updatedRequisitionData, 
          items: consolidatedItems,
          status: 'Pending', 
          dateRequested: new Date(reqToUpdate.dateRequested), 
          dateApproved: undefined, 
          approvedBy: undefined,
          dateIssued: undefined,   
          isAmended: reqToUpdate.isAmended || wasApproved, 
          lastUpdated: new Date(), 
        };

        set((state) => ({
          requisitions: state.requisitions.map((req) =>
            req.id === updatedReq.id ? updatedReq : req 
          ).sort((a,b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime()),
          lastUpdated: new Date()
        }));
      },

      updateRequisitionStatus: (requisitionId, status, adminId) => {
        set((state) => ({
          requisitions: state.requisitions.map((req) => {
            if (req.id === requisitionId) {
              const updatedReq = { ...req, status, lastUpdated: new Date() };
              if (status === 'Approved' && !req.dateApproved) {
                updatedReq.dateApproved = new Date();
                if (adminId) updatedReq.approvedBy = adminId;
              }
              if ((status === 'Issued' || status === 'Partially Issued')) {
                if(!updatedReq.dateApproved) { 
                    updatedReq.dateApproved = new Date();
                    if(adminId && !updatedReq.approvedBy) updatedReq.approvedBy = adminId;
                }
                if (!req.dateIssued) { 
                    updatedReq.dateIssued = new Date();
                }
              }
              if (status === 'Rejected' || (status === 'Pending' && !req.isAmended) ) { 
                updatedReq.dateApproved = undefined;
                updatedReq.approvedBy = undefined;
                updatedReq.dateIssued = undefined; 
              }
              return updatedReq;
            }
            return req;
          }).sort((a,b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime()),
          lastUpdated: new Date()
        }));
      },
      
      batchUpdateRequisitionStatus: (requisitionIds, status, adminId) => {
        let updatedCount = 0;
        const validTransitions: Record<RequisitionStatus, RequisitionStatus[]> = {
            Pending: ['Approved', 'Rejected', 'Issued', 'Partially Issued'],
            Approved: ['Issued', 'Partially Issued', 'Rejected'], 
            Rejected: ['Pending'], 
            Issued: [], 
            'Partially Issued': ['Issued', 'Rejected'], 
        };

        set((state) => {
            const newRequisitions = state.requisitions.map((req) => {
                if (requisitionIds.includes(req.id)) {
                    const allowedTargetStatuses = validTransitions[req.status] || [];
                    if (allowedTargetStatuses.includes(status)) {
                        const updatedReq = { ...req, status, lastUpdated: new Date() };
                        if (status === 'Approved' && !req.dateApproved) {
                            updatedReq.dateApproved = new Date();
                            if (adminId) updatedReq.approvedBy = adminId;
                        }
                        if ((status === 'Issued' || status === 'Partially Issued')) {
                            if (!updatedReq.dateApproved) {
                                updatedReq.dateApproved = new Date();
                                if (adminId && !updatedReq.approvedBy) updatedReq.approvedBy = adminId;
                            }
                            if (!req.dateIssued) {
                                updatedReq.dateIssued = new Date();
                            }
                        }
                         if (status === 'Rejected' || (status === 'Pending' && !req.isAmended)) {
                            updatedReq.dateApproved = undefined;
                            updatedReq.approvedBy = undefined;
                            updatedReq.dateIssued = undefined;
                        }
                        updatedCount++;
                        return updatedReq;
                    }
                }
                return req;
            });
            return {
                requisitions: newRequisitions.sort((a, b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime()),
                lastUpdated: new Date()
            };
        });
        return updatedCount;
    },


      deleteRequisition: (requisitionId) => {
        set((state) => ({
          requisitions: state.requisitions.filter((req) => req.id !== requisitionId),
          lastUpdated: new Date()
        }));
      },

      deleteMultipleRequisitions: (requisitionIds: string[]) => {
        set((state) => ({
          requisitions: state.requisitions.filter((req) => !requisitionIds.includes(req.id)),
          lastUpdated: new Date()
        }));
      },
      
      getRequisitionById: (requisitionId: string): Requisition | undefined => {
        return get().requisitions.find(req => req.id === requisitionId);
      },
      getPendingRequisitionsCount: () => {
        return get().requisitions.filter(req => req.status === 'Pending' || req.status === 'Approved').length;
      },
      setRequisitions: (requisitions) => set({ 
          requisitions: requisitions.map(r => ({
              ...r, 
              dateRequested: r.dateRequested ? new Date(r.dateRequested) : new Date(), 
              lastUpdated: r.lastUpdated ? new Date(r.lastUpdated) : new Date(), 
              dateApproved: r.dateApproved ? new Date(r.dateApproved) : undefined, 
              dateIssued: r.dateIssued ? new Date(r.dateIssued): undefined 
          })).sort((a,b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime()),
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
              return serializedReq;
            });
          }
          return value;
        },
        reviver: (key, value) => {
          if (requisitionDateFields.includes(key) && typeof value === 'string') {
            const d = new Date(value);
            if (!isNaN(d.getTime())) return d;
          }
          if (key === 'requisitions' && Array.isArray(value)) {
            return value.map((req: any) => {
              const revivedReq = { ...req };
              requisitionDateFields.forEach(dateKey => {
                 if (req[dateKey] && typeof req[dateKey] === 'string') {
                    const d = new Date(req[dateKey]);
                    // Ensure optional dates are not set to epoch if they were undefined/null
                    if (!isNaN(d.getTime())) revivedReq[dateKey] = d;
                    else if (req[dateKey] === null || req[dateKey] === undefined) revivedReq[dateKey] = undefined;
                    else revivedReq[dateKey] = new Date(0); // Fallback for unparseable but present strings
                } else if (!req[dateKey] && (dateKey === 'dateApproved' || dateKey === 'dateIssued')) {
                     revivedReq[dateKey] = undefined; // Explicitly set optional dates to undefined
                } else if (!req[dateKey]) {
                    revivedReq[dateKey] = new Date(0); // Fallback for required dates
                }
              });
              return revivedReq;
            });
          }
          return value;
        },
      }),
      version: 1,
    }
  )
);
