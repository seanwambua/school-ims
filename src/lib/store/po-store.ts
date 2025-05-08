
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { PurchaseOrder, PurchaseOrderItem, PurchaseOrderStatus } from '@/lib/types';
import { generateId } from '@/lib/utils'; // calculatePurchaseOrderTotal removed

const initialMockPurchaseOrders: PurchaseOrder[] = [];


interface PurchaseOrderState {
  purchaseOrders: PurchaseOrder[];
  addPurchaseOrder: (poData: Omit<PurchaseOrder, 'id' | 'poNumber' | 'dateGenerated' | 'status'>) => PurchaseOrder; // totalAmount removed
  updatePurchaseOrder: (updatedPO: Omit<PurchaseOrder, 'totalAmount'>) => void; // totalAmount removed
  updatePurchaseOrderStatus: (poId: string, status: PurchaseOrderStatus) => void;
  deletePurchaseOrder: (poId: string) => void;
  deleteMultiplePurchaseOrders: (poIds: string[]) => void; 
  getPurchaseOrderById: (poId: string) => PurchaseOrder | undefined;
  getPendingPurchaseOrdersCount: () => number;
}

export const usePurchaseOrderStore = create(
  persist<PurchaseOrderState>(
    (set, get) => ({
      purchaseOrders: initialMockPurchaseOrders,

      addPurchaseOrder: (poData) => {
        // const totalAmount = calculatePurchaseOrderTotal(poData.items); // Removed
        const newPurchaseOrder: PurchaseOrder = {
          ...poData,
          id: generateId('po'),
          poNumber: `PO-${generateId('').split('-')[1]}`, 
          dateGenerated: new Date(),
          status: 'Draft',
          // totalAmount, // Removed
        };
        set((state) => ({ purchaseOrders: [newPurchaseOrder, ...state.purchaseOrders].sort((a,b) => new Date(b.dateGenerated).getTime() - new Date(a.dateGenerated).getTime()) }));
        return newPurchaseOrder;
      },

      updatePurchaseOrder: (updatedPOData) => {
        // const totalAmount = calculatePurchaseOrderTotal(updatedPOData.items); // Removed
        const poToUpdate = get().purchaseOrders.find(po => po.id === updatedPOData.id);
        if (!poToUpdate) return;

        const updatedPO: PurchaseOrder = {
            ...poToUpdate, // Spread existing PO to keep all fields
            ...updatedPOData, // Spread updates
            dateGenerated: new Date(updatedPOData.dateGenerated), // Ensure date is a Date object
            // totalAmount, // Removed
        };

        set((state) => ({
          purchaseOrders: state.purchaseOrders.map((po) =>
            po.id === updatedPO.id ? updatedPO : po
          ).sort((a,b) => new Date(b.dateGenerated).getTime() - new Date(a.dateGenerated).getTime()),
        }));
      },

      updatePurchaseOrderStatus: (poId, status) => {
        set((state) => ({
          purchaseOrders: state.purchaseOrders.map((po) =>
            po.id === poId ? { ...po, status } : po
          ).sort((a,b) => new Date(b.dateGenerated).getTime() - new Date(a.dateGenerated).getTime()),
        }));
      },

      deletePurchaseOrder: (poId) => {
        set((state) => ({
          purchaseOrders: state.purchaseOrders.filter((po) => po.id !== poId),
        }));
      },
      
      deleteMultiplePurchaseOrders: (poIds: string[]) => {
        set((state) => ({
          purchaseOrders: state.purchaseOrders.filter((po) => !poIds.includes(po.id)),
        }));
      },

      getPurchaseOrderById: (poId: string) => {
        const po = get().purchaseOrders.find(po => po.id === poId);
        if (po) {
          return { ...po, dateGenerated: new Date(po.dateGenerated) };
        }
        return undefined;
      },
      getPendingPurchaseOrdersCount: () => {
        return get().purchaseOrders.filter(po => po.status === 'Pending Approval' || po.status === 'Approved' || po.status === 'Ordered').length;
      }
    }),
    {
      name: 'po-storage',
      storage: createJSONStorage(() => localStorage),
      serialize: (data) => {
        return JSON.stringify({
          ...data,
          state: {
            ...data.state,
            purchaseOrders: data.state.purchaseOrders.map(po => ({
              ...po,
              dateGenerated: po.dateGenerated instanceof Date ? po.dateGenerated.toISOString() : po.dateGenerated,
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
            purchaseOrders: data.state.purchaseOrders.map((po: PurchaseOrder & { dateGenerated: string }) => ({
              ...po,
              dateGenerated: new Date(po.dateGenerated),
            })),
          },
        };
      },
    }
  )
);

