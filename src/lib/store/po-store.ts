
import { create } from 'zustand';
import type { PurchaseOrder as PrismaPurchaseOrder, PurchaseOrderItem as PrismaPurchaseOrderItem, PurchaseOrderStatus, Supplier, StaffMember, Item as InventoryItem } from '@prisma/client';
import type { PurchaseOrderFormValues, PurchaseOrderItemSchemaValues } from '@/lib/schemas';
import { getDisplayValue } from '../utils';
import { processApiPurchaseOrder, processApiPurchaseOrderItem } from '../api/apiUtils';

// Define the application's PurchaseOrder type, extending or mapping Prisma's
export interface PurchaseOrder extends Omit<PrismaPurchaseOrder, 'items' | 'supplier' | 'createdBy' | 'approvedBy'> {
  items: PurchaseOrderItem[];
  supplier?: Supplier | null;
  createdBy: StaffMember; // Assuming createdBy is always a StaffMember and populated
  approvedBy?: StaffMember | null;
}
export interface PurchaseOrderItem extends Omit<PrismaPurchaseOrderItem, 'inventoryItem' | 'purchaseOrder'> {
  inventoryItem?: InventoryItem | null; // This is if you want to link to existing inventory
}


interface PurchaseOrderState {
  purchaseOrders: PurchaseOrder[];
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;

  fetchPurchaseOrders: () => Promise<void>;
  addPurchaseOrder: (poData: PurchaseOrderFormValues) => Promise<PurchaseOrder | null>;
  updatePurchaseOrder: (poId: string, updatedData: Partial<PurchaseOrderFormValues>) => Promise<boolean>;
  updatePurchaseOrderStatus: (poId: string, status: PurchaseOrderStatus, adminUserId?: string) => Promise<boolean>;
  batchUpdatePurchaseOrderStatus: (poIds: string[], targetStatus: PurchaseOrderStatus, adminUserId?: string) => Promise<number>;
  deletePurchaseOrder: (poId: string) => Promise<boolean>;
  deleteMultiplePurchaseOrders: (poIds: string[]) => Promise<boolean>;
  getPurchaseOrderById: (poId: string) => PurchaseOrder | undefined;
  getPendingPurchaseOrdersCount: () => number;
  setPurchaseOrders: (purchaseOrders: PurchaseOrder[]) => void;
}


export const usePurchaseOrderStore = create<PurchaseOrderState>(
    (set, get) => ({
      purchaseOrders: [],
      isLoading: false,
      error: null,
      lastUpdated: null,

      fetchPurchaseOrders: async () => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch('/api/purchase-orders');
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Failed to fetch purchase orders' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
          }
          const data = await response.json();
          set({
            purchaseOrders: data.map(processApiPurchaseOrder).sort((a: PurchaseOrder, b: PurchaseOrder) => new Date(b.dateGenerated).getTime() - new Date(a.dateGenerated).getTime()),
            isLoading: false,
            lastUpdated: new Date()
          });
        } catch (error: any) {
          console.error("Failed to fetch purchase orders:", error);
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
        }
      },

      addPurchaseOrder: async (poData) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch('/api/purchase-orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(poData),
          });
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Failed to add purchase order' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
          }
          const newPurchaseOrder = await response.json();
          const processedNewPO = processApiPurchaseOrder(newPurchaseOrder);
          set((state) => ({
            purchaseOrders: [...state.purchaseOrders, processedNewPO].sort((a,b) => new Date(b.dateGenerated).getTime() - new Date(a.dateGenerated).getTime()),
            isLoading: false,
            lastUpdated: new Date()
          }));
          return processedNewPO;
        } catch (error: any) {
          console.error("Failed to add purchase order:", error);
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
          return null;
        }
      },
      
      updatePurchaseOrder: async (poId, updatedData) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch(`/api/purchase-orders/${poId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...updatedData, operation: 'amend' }),
          });
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Failed to update purchase order' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
          }
          const updatedPO = await response.json();
          const processedUpdatedPO = processApiPurchaseOrder(updatedPO);
          set(state => ({
            purchaseOrders: state.purchaseOrders.map(po =>
              po.id === poId ? processedUpdatedPO : po
            ).sort((a,b) => new Date(b.dateGenerated).getTime() - new Date(a.dateGenerated).getTime()),
            isLoading: false,
            lastUpdated: new Date()
          }));
          return true;
        } catch (error: any) {
          console.error("Failed to update purchase order:", error);
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
          return false;
        }
      },

      updatePurchaseOrderStatus: async (poId, status, adminUserId) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch(`/api/purchase-orders/${poId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status, adminUserId, operation: 'status_update' }),
          });
           if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: `Failed to update PO status for ${poId}` }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
          }
          const updatedPO = await response.json();
          const processed = processApiPurchaseOrder(updatedPO);
           set(state => ({
            purchaseOrders: state.purchaseOrders.map(po => po.id === poId ? processed : po).sort((a,b) => new Date(b.dateGenerated).getTime() - new Date(a.dateGenerated).getTime()),
            isLoading: false,
            lastUpdated: new Date(),
          }));
          return true;
        } catch (error: any) {
          console.error(`Failed to update status for PO ${poId}:`, error);
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
          return false;
        }
      },
      
      batchUpdatePurchaseOrderStatus: async (poIds, targetStatus, adminUserId) => {
        set({ isLoading: true, error: null });
        let successCount = 0;
        const currentPOs = get().purchaseOrders;
        const updatedPOsState = [...currentPOs];
        let cumulativeError = "";

        for (const poId of poIds) {
          try {
            const response = await fetch(`/api/purchase-orders/${poId}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ status: targetStatus, adminUserId, operation: 'status_update' }),
            });
            if (!response.ok) {
              const errorData = await response.json().catch(() => ({ message: `Failed to update status for PO ${poId}`}));
              const poNumber = currentPOs.find(p => p.id === poId)?.poNumber || poId;
              const errorMessage = `PO ${poNumber}: ${errorData.message || response.statusText}`;
              console.error(errorMessage);
              cumulativeError = cumulativeError ? `${cumulativeError}; ${errorMessage}` : errorMessage;
              continue;
            }
            const updatedPOFromServer = await response.json();
            const processed = processApiPurchaseOrder(updatedPOFromServer);
            const index = updatedPOsState.findIndex(p => p.id === poId);
            if (index !== -1) {
              updatedPOsState[index] = processed;
              successCount++;
            }
          } catch (error: any) {
             const poNumber = currentPOs.find(p => p.id === poId)?.poNumber || poId;
            const errorMessage = `PO ${poNumber} (local error): ${error.message}`;
            console.error(errorMessage, error);
            cumulativeError = cumulativeError ? `${cumulativeError}; ${errorMessage}` : errorMessage;
          }
        }
        set({
          purchaseOrders: updatedPOsState.sort((a,b) => new Date(b.dateGenerated).getTime() - new Date(a.dateGenerated).getTime()),
          isLoading: false,
          error: cumulativeError || null,
          lastUpdated: new Date()
        });
        return successCount;
      },

      deletePurchaseOrder: async (poId) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch(`/api/purchase-orders/${poId}`, { method: 'DELETE' });
           if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Failed to delete purchase order' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
          }
          set(state => ({
            purchaseOrders: state.purchaseOrders.filter(po => po.id !== poId),
            isLoading: false,
            lastUpdated: new Date()
          }));
          return true;
        } catch (error: any) {
          console.error("Failed to delete purchase order:", error);
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
          return false;
        }
      },
      
      deleteMultiplePurchaseOrders: async (poIds) => {
        set({ isLoading: true, error: null });
        let allSuccessful = true;
        let successfullyDeletedIds: string[] = [];
        let cumulativeError = "";
        const currentPOs = get().purchaseOrders;

        for (const poId of poIds) {
            try {
                const response = await fetch(`/api/purchase-orders/${poId}`, { method: 'DELETE' });
                if (!response.ok) {
                    allSuccessful = false;
                    const errorData = await response.json().catch(() => ({ message: `Failed to delete PO ${poId}`}));
                    const poNumber = currentPOs.find(p => p.id === poId)?.poNumber || poId;
                    const errorMessage = `PO ${poNumber}: ${errorData.message || response.statusText}`;
                    console.error(errorMessage);
                    cumulativeError = cumulativeError ? `${cumulativeError}; ${errorMessage}` : errorMessage;
                } else {
                     successfullyDeletedIds.push(poId);
                }
            } catch (error: any) {
                allSuccessful = false;
                const poNumber = currentPOs.find(p => p.id === poId)?.poNumber || poId;
                const errorMessage = `PO ${poNumber} (local error): ${error.message}`;
                console.error(errorMessage, error);
                cumulativeError = cumulativeError ? `${cumulativeError}; ${errorMessage}` : errorMessage;
            }
        }
        if(successfullyDeletedIds.length > 0){
            set(state => ({
                purchaseOrders: state.purchaseOrders.filter(po => !successfullyDeletedIds.includes(po.id)),
            }));
        }
        set({ isLoading: false, error: cumulativeError || null, lastUpdated: new Date() });
        return allSuccessful;
      },

      getPurchaseOrderById: (poId: string) => {
        return get().purchaseOrders.find(po => po.id === poId);
      },
      getPendingPurchaseOrdersCount: () => {
        return get().purchaseOrders.filter(po => {
            const status = getDisplayValue(po.status) as PurchaseOrderStatus; // Ensure display value is used for logic
            return status === 'Pending Approval' || status === 'Approved' || status === 'Ordered';
        }).length;
      },
      setPurchaseOrders: (purchaseOrders) => set({ 
          purchaseOrders: purchaseOrders.map(processApiPurchaseOrder).sort((a,b) => new Date(b.dateGenerated).getTime() - new Date(a.dateGenerated).getTime()),
          isLoading: false,
          error: null,
          lastUpdated: new Date()
      }),
    })
);

if (typeof window !== 'undefined') {
  usePurchaseOrderStore.getState().fetchPurchaseOrders();
}
