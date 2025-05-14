
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Requisition, RequisitionItem, RequisitionStatus } from '@/lib/types';
import { generateId } from '@/lib/utils';
import { useInventoryStore } from './inventory-store'; 

const initialMockRequisitions: Requisition[] = [];

interface RequisitionState {
  requisitions: Requisition[];
  lastUpdated: Date;
  addRequisition: (requisitionData: Omit<Requisition, 'id' | 'requisitionNumber' | 'dateRequested' | 'status' | 'isAmended' | 'lastUpdated'>) => Requisition;
  updateRequisitionStatus: (requisitionId: string, status: RequisitionStatus, adminId?: string) => void;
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
                if(!updatedReq.dateApproved) { // If it wasn't approved formally before, mark as approved now
                    updatedReq.dateApproved = new Date();
                    if(adminId && !updatedReq.approvedBy) updatedReq.approvedBy = adminId;
                }
                if (!req.dateIssued) { // Only set dateIssued if it's the first time it's being issued/partially issued
                    updatedReq.dateIssued = new Date();
                }
              }
              if (status === 'Rejected' || (status === 'Pending' && !req.isAmended) ) { 
                // If reverting to Pending from other than Approved (e.g. after edit of Rejected),
                // or if it's a simple rejection, clear approval details.
                // If it's an amendment (isAmended is true), Pending status keeps old approval details for context.
                updatedReq.dateApproved = undefined;
                updatedReq.approvedBy = undefined;
                updatedReq.dateIssued = undefined; // Also clear issued date if rejected or reset to pending from non-amended
              }
              return updatedReq;
            }
            return req;
          }).sort((a,b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime()),
          lastUpdated: new Date()
        }));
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
      storage: createJSONStorage(() => localStorage),
      serialize: (data) => {
        const { requisitions, lastUpdated, ...restOfState } = data.state;
        const serializedState = {
            ...restOfState,
            requisitions: requisitions.map(req => ({
              ...req,
              dateRequested: req.dateRequested instanceof Date ? req.dateRequested.toISOString() : String(req.dateRequested),
              dateApproved: req.dateApproved instanceof Date ? req.dateApproved.toISOString() : req.dateApproved,
              dateIssued: req.dateIssued instanceof Date ? req.dateIssued.toISOString() : req.dateIssued,
              lastUpdated: req.lastUpdated instanceof Date ? req.lastUpdated.toISOString() : String(req.lastUpdated),
            })),
            lastUpdated: lastUpdated instanceof Date ? lastUpdated.toISOString() : String(lastUpdated),
        };
        return JSON.stringify({ ...data, state: serializedState });
      },
      deserialize: (str) => {
        const data = JSON.parse(str);
        const state = data.state || {};
        return {
          ...data,
          state: {
            ...state,
            requisitions: Array.isArray(state.requisitions) ? state.requisitions.map((req: any) => ({
              ...req,
              dateRequested: req.dateRequested ? new Date(req.dateRequested) : new Date(0),
              dateApproved: req.dateApproved ? new Date(req.dateApproved) : undefined,
              dateIssued: req.dateIssued ? new Date(req.dateIssued) : undefined,
              lastUpdated: req.lastUpdated ? new Date(req.lastUpdated) : new Date(0),
            })) : initialMockRequisitions,
            lastUpdated: state.lastUpdated ? new Date(state.lastUpdated) : new Date(0),
          },
        };
      },
    }
  )
);

