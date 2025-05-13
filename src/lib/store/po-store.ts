
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { PurchaseOrder, PurchaseOrderItem, PurchaseOrderStatus } from '@/lib/types';
import { generateId } from '@/lib/utils'; 

const initialMockPurchaseOrders: PurchaseOrder[] = [];


interface PurchaseOrderState {
  purchaseOrders: PurchaseOrder[];
  addPurchaseOrder: (poData: Omit<PurchaseOrder, 'id' | 'poNumber' | 'dateGenerated' | 'status'>) => PurchaseOrder; 
  updatePurchaseOrder: (updatedPO: Omit<PurchaseOrder, 'totalAmount'>) => void; 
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
        
        const newPurchaseOrder: PurchaseOrder = {
          ...poData,
          id: generateId('po'),
          poNumber: `PO-${generateId('').split('-')[1]}`, 
          dateGenerated: new Date(),
          status: 'Draft',
          
        };
        set((state) => ({ purchaseOrders: [newPurchaseOrder, ...state.purchaseOrders].sort((a,b) => new Date(b.dateGenerated).getTime() - new Date(a.dateGenerated).getTime()) }));
        return newPurchaseOrder;
      },

      updatePurchaseOrder: (updatedPOData) => {
        
        const poToUpdate = get().purchaseOrders.find(po => po.id === updatedPOData.id);
        if (!poToUpdate) return;

        const updatedPO: PurchaseOrder = {
            ...poToUpdate, 
            ...updatedPOData, 
            dateGenerated: new Date(updatedPOData.dateGenerated), 
            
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
        // Returns direct reference; Date conversion handled by deserialize.
        return get().purchaseOrders.find(po => po.id === poId);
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
        const state = data.state || {};
        return {
          ...data,
          state: {
            ...state,
            purchaseOrders: Array.isArray(state.purchaseOrders) ? state.purchaseOrders.map((po: PurchaseOrder & { dateGenerated: string | Date }) => ({
              ...po,
              dateGenerated: new Date(po.dateGenerated),
            })) : initialMockPurchaseOrders,
          },
        };
      },
    }
  )
);

