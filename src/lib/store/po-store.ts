
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { PurchaseOrder, PurchaseOrderItem, PurchaseOrderStatus } from '@/lib/types';

// Mock data from purchase-orders/page.tsx
const initialMockPurchaseOrders: PurchaseOrder[] = [];
// Array.from({ length: 25 }, (_, i) => {
//     const statuses: PurchaseOrderStatus[] = ['Draft', 'Pending Approval', 'Approved', 'Ordered', 'Received', 'Cancelled'];
//     const status = statuses[i % statuses.length];
//     const suppliers = ['Supplier A', 'Supplier B', 'Supplier C', 'Supplier D'];
//     const supplier = suppliers[i % suppliers.length];

//     return {
//         id: `po-${String(i + 1).padStart(3, '0')}`,
//         poNumber: `PO-${String(new Date().getFullYear()).slice(-2)}${String(i + 1).padStart(4, '0')}`,
//         dateGenerated: new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000),
//         supplier: supplier,
//         items: [
//             { itemId: `item-${String(i % 15 + 1).padStart(3, '0')}`, itemName: `Item ${i % 15 + 1}`, quantity: Math.floor(Math.random() * 100) + 10, unitPrice: parseFloat((Math.random() * 50 + 5).toFixed(2)) },
//             ...(i % 4 === 0 ? [{ itemId: `item-${String(i % 15 + 6).padStart(3, '0')}`, itemName: `Item ${i % 15 + 6}`, quantity: Math.floor(Math.random() * 50) + 5, unitPrice: parseFloat((Math.random() * 20 + 2).toFixed(2)) }] : [])
//         ],
//         status: status,
//         totalAmount: 0, // Will be calculated below
//         createdBy: `staff-${(i % 2) + 1}`,
//         notes: status === 'Cancelled' ? 'Duplicate order' : (i % 6 === 0 ? 'Follow up on delivery date' : undefined),
//     };
// }).map(po => ({
//     ...po,
//     totalAmount: po.items.reduce((sum, item) => sum + (item.quantity * (item.unitPrice ?? 0)), 0)
// }));


interface PurchaseOrderState {
  purchaseOrders: PurchaseOrder[];
  addPurchaseOrder: (poData: Omit<PurchaseOrder, 'id' | 'poNumber' | 'dateGenerated' | 'status' | 'totalAmount'>) => PurchaseOrder;
  updatePurchaseOrder: (updatedPO: PurchaseOrder) => void;
  updatePurchaseOrderStatus: (poId: string, status: PurchaseOrderStatus) => void;
  deletePurchaseOrder: (poId: string) => void;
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
        // TODO: If status is 'Received', update inventoryStore.items (handled in purchase-orders/page.tsx)
      },

      deletePurchaseOrder: (poId) => {
        set((state) => ({
          purchaseOrders: state.purchaseOrders.filter((po) => po.id !== poId),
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
      // Custom serialization/deserialization for Date objects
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
