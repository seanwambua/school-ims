
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Requisition, RequisitionItem, RequisitionStatus } from '@/lib/types';
import { generateId, getDisplayValue, prepareOptionalValueForStorage, prepareValueForStorage } from '@/lib/utils';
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
    // Use plain text for map key decision
    const plainItemName = getDisplayValue(item.itemName);
    const key = item.itemId 
                ? `id-${item.itemId}` 
                : `name-${(plainItemName || '').toLowerCase().trim()}`;

    if (!plainItemName && !item.itemId) continue; 

    if (itemMap.has(key)) {
      const existingItem = itemMap.get(key)!;
      existingItem.quantityRequested += item.quantityRequested;
      
      // Logic to preserve existing item details if possible, but update if new item has more specific info
      if (!existingItem.itemId && item.itemId) { // If existing item in map was by name, and current item has ID
        existingItem.itemId = item.itemId;
        const invItem = useInventoryStore.getState().getItemById(item.itemId);
        if (invItem) {
            existingItem.itemName = prepareValueForStorage(getDisplayValue(invItem.name))!; // Store in encrypted form
            existingItem.itemDescription = prepareOptionalValueForStorage(item.itemDescription || getDisplayValue(invItem.description) || getDisplayValue(existingItem.itemDescription));
            existingItem.itemUnit = prepareOptionalValueForStorage(item.itemUnit || getDisplayValue(invItem.unit) || getDisplayValue(existingItem.itemUnit));
        }
      } else if (existingItem.itemId && item.itemId && existingItem.itemId === item.itemId) { // Both have same ID
        const invItem = useInventoryStore.getState().getItemById(item.itemId);
         if (invItem) { // Should always be true if itemId is valid
            existingItem.itemName = prepareValueForStorage(getDisplayValue(invItem.name))!;
            existingItem.itemDescription = prepareOptionalValueForStorage(item.itemDescription || getDisplayValue(invItem.description) || getDisplayValue(existingItem.itemDescription));
            existingItem.itemUnit = prepareOptionalValueForStorage(item.itemUnit || getDisplayValue(invItem.unit) || getDisplayValue(existingItem.itemUnit));
        }
      }
      // If existing is by ID, and current is by name (no ID), no change to existingItem's ID or name.
      // Update description/unit if current item provides them and existing doesn't have them.
      if (!existingItem.itemDescription && item.itemDescription) existingItem.itemDescription = prepareOptionalValueForStorage(item.itemDescription);
      if (!existingItem.itemUnit && item.itemUnit) existingItem.itemUnit = prepareOptionalValueForStorage(item.itemUnit);

    } else {
      if (!item.itemId && (!plainItemName || plainItemName.trim() === "")) {
        console.warn("Skipping item with empty name during consolidation.");
        continue;
      }

      let resolvedItemId = item.itemId;
      let resolvedItemName = plainItemName; // Use plain for lookup
      let resolvedDescription = item.itemDescription;
      let resolvedUnit = item.itemUnit;

      if (!resolvedItemId && plainItemName) { // If no ID, try to find by name in inventory
        const invItemByName = useInventoryStore.getState().items.find(
          inv => getDisplayValue(inv.name).toLowerCase() === plainItemName.toLowerCase().trim()
        );
        if (invItemByName) {
          resolvedItemId = invItemByName.id;
          resolvedItemName = getDisplayValue(invItemByName.name); // Keep plain for now, will be prepared below
          resolvedDescription = item.itemDescription || getDisplayValue(invItemByName.description);
          resolvedUnit = item.itemUnit || getDisplayValue(invItemByName.unit);
        }
      }
      
      itemMap.set(key, {
        itemId: resolvedItemId, // This might be undefined if new item
        itemName: prepareValueForStorage(resolvedItemName)!, // Store encrypted
        itemDescription: prepareOptionalValueForStorage(resolvedDescription),
        itemUnit: prepareOptionalValueForStorage(resolvedUnit),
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
          id: generateId('req'),
          requisitionNumber: `REQ-${generateId('').split('-')[1]}`, 
          requestedBy: {
            id: requisitionData.requestedBy.id,
            name: prepareValueForStorage(requisitionData.requestedBy.name)!,
            type: requisitionData.requestedBy.type,
          },
          dateRequested: new Date(),
          items: consolidatedItems, // Already prepared for storage
          status: 'Pending',
          reason: prepareOptionalValueForStorage(requisitionData.reason),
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
        
        const wasApproved = getDisplayValue(reqToUpdate.status) === 'Approved';

        const updatedReq: Requisition = {
          ...reqToUpdate, 
          // ...updatedRequisitionData, // Spreading this will overwrite id, requisitionNumber, etc.
          requestedBy: {
            id: updatedRequisitionData.requestedBy.id,
            name: prepareValueForStorage(updatedRequisitionData.requestedBy.name)!,
            type: updatedRequisitionData.requestedBy.type,
          },
          items: consolidatedItems, // Already prepared for storage
          reason: prepareOptionalValueForStorage(updatedRequisitionData.reason),
          status: 'Pending', 
          // dateRequested: new Date(reqToUpdate.dateRequested), // Keep original request date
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
              const updatedReq = { ...req, status: prepareValueForStorage(status) as RequisitionStatus, lastUpdated: new Date() };
              if (status === 'Approved' && !req.dateApproved) {
                updatedReq.dateApproved = new Date();
                if (adminId) updatedReq.approvedBy = prepareValueForStorage(adminId);
              }
              if ((status === 'Issued' || status === 'Partially Issued')) {
                if(!updatedReq.dateApproved) { 
                    updatedReq.dateApproved = new Date();
                    if(adminId && !updatedReq.approvedBy) updatedReq.approvedBy = prepareValueForStorage(adminId);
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
                    const currentStatus = getDisplayValue(req.status) as RequisitionStatus;
                    const allowedTargetStatuses = validTransitions[currentStatus] || [];
                    if (allowedTargetStatuses.includes(status)) {
                        const updatedReq = { ...req, status: prepareValueForStorage(status) as RequisitionStatus, lastUpdated: new Date() };
                        if (status === 'Approved' && !req.dateApproved) {
                            updatedReq.dateApproved = new Date();
                            if (adminId) updatedReq.approvedBy = prepareValueForStorage(adminId);
                        }
                        if ((status === 'Issued' || status === 'Partially Issued')) {
                            if (!updatedReq.dateApproved) {
                                updatedReq.dateApproved = new Date();
                                if (adminId && !updatedReq.approvedBy) updatedReq.approvedBy = prepareValueForStorage(adminId);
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
        return get().requisitions.filter(req => getDisplayValue(req.status) === 'Pending' || getDisplayValue(req.status) === 'Approved').length;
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
                    if (!isNaN(d.getTime())) revivedReq[dateKey] = d;
                    else if (req[dateKey] === null || req[dateKey] === undefined) revivedReq[dateKey] = undefined;
                    else revivedReq[dateKey] = new Date(0); 
                } else if (!req[dateKey] && (dateKey === 'dateApproved' || dateKey === 'dateIssued')) {
                     revivedReq[dateKey] = undefined; 
                } else if (!req[dateKey]) {
                    revivedReq[dateKey] = new Date(0); 
                }
              });
              return revivedReq;
            });
          }
          return value;
        },
      }),
      version: 1,
      migrate: (persistedState: unknown, version: number) => {
        console.log(`Migrating requisition-storage from version ${version}`);
        return persistedState as RequisitionState;
      },
    }
  )
);
