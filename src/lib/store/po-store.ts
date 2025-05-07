
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { PurchaseOrder, PurchaseOrderItem, PurchaseOrderStatus } from '@/lib/types';

const initialMockPurchaseOrders: PurchaseOrder[] = [];


interface PurchaseOrderState {
  purchaseOrders: PurchaseOrder[];
  addPurchaseOrder: (poData: Omit<PurchaseOrder, 'id' | 'poNumber' | 'dateGenerated' | 'status' | 'totalAmount'>) => PurchaseOrder;
  updatePurchaseOrder: (updatedPO: PurchaseOrder) => void;
  updatePurchaseOrderStatus: (poId: string, status: PurchaseOrderStatus) => void;
  deletePurchaseOrder: (poId: string) => void;
  deleteMultiplePurchaseOrders: (poIds: string[]) => void; // New
  getPurchaseOrderById: (poId: string) => PurchaseOrder | undefined;
}

export const usePurchaseOrderStore = create(
  persist<PurchaseOrderState>(
    (set, get) => ({
      purchaseOrders: initialMockPurchaseOrders,

      addPurchaseOrder: (poData) => {
        const totalAmount = poData.items.reduce((sum, item) => sum + (item.quantity * (item.unitPrice ?? 0)), 0);
        const newPurchaseOrder: PurchaseOrder = {
          ...poData,
          id: `po-${Date.now()}`,
          poNumber: `PO-${Date.now().toString().slice(-6)}`,
          dateGenerated: new Date(),
          status: 'Draft',
          totalAmount,
        };
        set((state) => ({ purchaseOrders: [newPurchaseOrder, ...state.purchaseOrders].sort((a,b) => new Date(b.dateGenerated).getTime() - new Date(a.dateGenerated).getTime()) }));
        return newPurchaseOrder;
      },

      updatePurchaseOrder: (updatedPO) => {
        const totalAmount = updatedPO.items.reduce((sum, item) => sum + (item.quantity * (item.unitPrice ?? 0)), 0);
        set((state) => ({
          purchaseOrders: state.purchaseOrders.map((po) =>
            po.id === updatedPO.id ? { ...updatedPO, totalAmount, dateGenerated: new Date(updatedPO.dateGenerated) } : po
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
