import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Requisition, RequisitionItem, RequisitionStatus } from '@/lib/types';
import { generateId } from '@/lib/utils';
import { useInventoryStore } from './inventory-store'; // Import for potential item detail enrichment

const initialMockRequisitions: Requisition[] = [];


interface RequisitionState {
  requisitions: Requisition[];
  addRequisition: (requisitionData: Omit<Requisition, 'id' | 'requisitionNumber' | 'dateRequested' | 'status' | 'isAmended'>) => Requisition;
  updateRequisitionStatus: (requisitionId: string, status: RequisitionStatus, adminId?: string) => void;
  updateRequisition: (updatedRequisitionData: Omit<Requisition, 'totalAmount' | 'dateRequested' | 'requisitionNumber' | 'isAmended'> & { id: string }) => void; 
  deleteRequisition: (requisitionId: string) => void;
  deleteMultipleRequisitions: (requisitionIds: string[]) => void; 
  getRequisitionById: (requisitionId: string) => Requisition | undefined;
  getPendingRequisitionsCount: () => number;
}

const consolidateRequisitionItems = (items: RequisitionItem[]): RequisitionItem[] => {
  const itemMap = new Map<string, RequisitionItem>();

  for (const item of items) {
    // Prefer itemId for existing inventory items, otherwise use normalized itemName for new requests.
    const key = item.itemId 
                ? `id-${item.itemId}` 
                : `name-${(item.itemName || '').toLowerCase().trim()}`;

    if (!item.itemName && !item.itemId) continue; // Skip items with no identifier

    if (itemMap.has(key)) {
      const existingItem = itemMap.get(key)!;
      existingItem.quantityRequested += item.quantityRequested;
      
      // If merging a "new item request" with an "existing inventory item" entry for the same conceptual item,
      // prioritize details from the entry that has an itemId (if available).
      if (!existingItem.itemId && item.itemId) {
        existingItem.itemId = item.itemId;
        // Update details if the linked item provides them and current ones are generic
        const invItem = useInventoryStore.getState().getItemById(item.itemId);
        if (invItem) {
            existingItem.itemName = invItem.name; // Always update to the canonical name from inventory
            existingItem.itemDescription = item.itemDescription || invItem.description || existingItem.itemDescription;
            existingItem.itemUnit = item.itemUnit || invItem.unit || existingItem.itemUnit;
        }
      } else if (existingItem.itemId && item.itemId && existingItem.itemId === item.itemId) {
        // If both have itemId and they are the same, ensure canonical details are used.
        const invItem = useInventoryStore.getState().getItemById(item.itemId);
         if (invItem) {
            existingItem.itemName = invItem.name;
            existingItem.itemDescription = item.itemDescription || invItem.description || existingItem.itemDescription;
            existingItem.itemUnit = item.itemUnit || invItem.unit || existingItem.itemUnit;
        }
      }
      // For new item requests (no itemId), if descriptions or units differ, the first one encountered is kept.
      // Or, implement more sophisticated merging logic if needed (e.g., concatenate descriptions).
    } else {
      // For new item requests, ensure itemName is not empty
      if (!item.itemId && (!item.itemName || item.itemName.trim() === "")) {
        // This case should ideally be caught by form validation, but as a safeguard:
        console.warn("Skipping item with empty name during consolidation.");
        continue;
      }

      // Try to resolve new item requests by name against inventory if no itemId is provided yet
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
          resolvedItemName = invItemByName.name; // Use canonical name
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
        quantityIssued: 0, // New/consolidated items start with 0 issued in the context of submission/edit
      });
    }
  }
  return Array.from(itemMap.values());
};


export const useRequisitionStore = create(
  persist<RequisitionState>(
    (set, get) => ({
      requisitions: initialMockRequisitions,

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
        };
        set((state) => ({ requisitions: [newRequisition, ...state.requisitions].sort((a,b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime()) }));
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
          status: 'Pending', // Editing resets status to Pending
          dateRequested: new Date(reqToUpdate.dateRequested), // Keep original request date
          dateApproved: undefined, // Clear approval details
          approvedBy: undefined,
          dateIssued: undefined,   // Clear issue details
          isAmended: reqToUpdate.isAmended || wasApproved, // Mark as amended if it was approved, or retain existing amended status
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
                if(!updatedReq.dateApproved) updatedReq.dateApproved = new Date(); 
                if(adminId && !updatedReq.approvedBy) updatedReq.approvedBy = adminId;
                updatedReq.dateIssued = new Date();
              }
              if (status === 'Rejected' || status === 'Pending') { 
                // Don't clear approval details if it was already approved and is just being reset to pending by an amendment
                if (!updatedReq.isAmended) {
                    updatedReq.dateApproved = undefined;
                    updatedReq.approvedBy = undefined;
                }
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
        return get().requisitions.find(req => req.id === requisitionId);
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

