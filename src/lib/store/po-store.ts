
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { PurchaseOrder, PurchaseOrderItem, PurchaseOrderStatus } from '@/lib/types';
import { generateId } from '@/lib/utils'; 

const initialMockPurchaseOrders: PurchaseOrder[] = [];

interface PurchaseOrderState {
  purchaseOrders: PurchaseOrder[];
  lastUpdated: Date;
  addPurchaseOrder: (poData: Omit<PurchaseOrder, 'id' | 'poNumber' | 'dateGenerated' | 'status' | 'lastUpdated'>) => PurchaseOrder; 
  updatePurchaseOrder: (updatedPO: Omit<PurchaseOrder, 'totalAmount' | 'lastUpdated'>) => void; 
  updatePurchaseOrderStatus: (poId: string, status: PurchaseOrderStatus, adminId?: string) => void;
  batchUpdatePurchaseOrderStatus: (poIds: string[], targetStatus: PurchaseOrderStatus, adminId?: string) => number; 
  deletePurchaseOrder: (poId: string) => void;
  deleteMultiplePurchaseOrders: (poIds: string[]) => void; 
  getPurchaseOrderById: (poId: string) => PurchaseOrder | undefined;
  getPendingPurchaseOrdersCount: () => number;
  setPurchaseOrders: (purchaseOrders: PurchaseOrder[]) => void;
}

export const usePurchaseOrderStore = create(
  persist<PurchaseOrderState>(
    (set, get) => ({
      purchaseOrders: initialMockPurchaseOrders,
      lastUpdated: new Date(0),

      addPurchaseOrder: (poData) => {
        const newPurchaseOrder: PurchaseOrder = {
          ...poData,
          id: generateId('po'),
          poNumber: `PO-${generateId('').split('-')[1]}`, 
          dateGenerated: new Date(),
          status: 'Draft',
          lastUpdated: new Date(),
        };
        set((state) => ({ 
            purchaseOrders: [newPurchaseOrder, ...state.purchaseOrders].sort((a,b) => new Date(b.dateGenerated).getTime() - new Date(a.dateGenerated).getTime()),
            lastUpdated: new Date()
        }));
        return newPurchaseOrder;
      },

      updatePurchaseOrder: (updatedPOData) => {
        const poToUpdate = get().purchaseOrders.find(po => po.id === updatedPOData.id);
        if (!poToUpdate) return;

        const updatedPO: PurchaseOrder = {
            ...poToUpdate, 
            ...updatedPOData, 
            dateGenerated: new Date(updatedPOData.dateGenerated), 
            lastUpdated: new Date(),
        };

        set((state) => ({
          purchaseOrders: state.purchaseOrders.map((po) =>
            po.id === updatedPO.id ? updatedPO : po
          ).sort((a,b) => new Date(b.dateGenerated).getTime() - new Date(a.dateGenerated).getTime()),
          lastUpdated: new Date()
        }));
      },

      updatePurchaseOrderStatus: (poId, status, adminId) => {
        set((state) => ({
          purchaseOrders: state.purchaseOrders.map((po) => {
            if (po.id === poId) {
              const updatedPo = { ...po, status, lastUpdated: new Date() };
              if (status === 'Approved' && !po.dateApproved) {
                updatedPo.dateApproved = new Date();
                if (adminId) updatedPo.approvedBy = adminId;
              }
              if (status === 'Ordered' && po.status === 'Approved' && !updatedPo.dateOrdered) {
                updatedPo.dateOrdered = new Date();
              }
              if (status === 'Received' && po.status === 'Ordered' && !updatedPo.dateReceived) {
                updatedPo.dateReceived = new Date();
              }
              if (status === 'Cancelled' && !updatedPo.dateCancelled) {
                updatedPo.dateCancelled = new Date();
              }
              if (status === 'Pending Approval' || status === 'Draft') {
                updatedPo.dateApproved = undefined;
                updatedPo.approvedBy = undefined;
                updatedPo.dateOrdered = undefined;
                updatedPo.dateReceived = undefined;
                updatedPo.dateCancelled = undefined;
              }
              return updatedPo;
            }
            return po;
          }).sort((a,b) => new Date(b.dateGenerated).getTime() - new Date(a.dateGenerated).getTime()),
          lastUpdated: new Date()
        }));
      },
      
      batchUpdatePurchaseOrderStatus: (poIds, targetStatus, adminId) => {
        let updatedCount = 0;
        const validTransitions: Record<PurchaseOrderStatus, PurchaseOrderStatus[]> = {
          Draft: ['Pending Approval', 'Cancelled'],
          'Pending Approval': ['Approved', 'Draft', 'Cancelled'],
          Approved: ['Ordered', 'Cancelled'],
          Ordered: ['Received', 'Cancelled'], 
          Received: [],
          Cancelled: [],
        };

        set((state) => {
          const newPurchaseOrders = state.purchaseOrders.map((po) => {
            if (poIds.includes(po.id)) {
              const allowedTargetStatuses = validTransitions[po.status] || [];
              if (allowedTargetStatuses.includes(targetStatus)) {
                const updatedPo = { ...po, status: targetStatus, lastUpdated: new Date() };
                 if (targetStatus === 'Approved' && !po.dateApproved) {
                    updatedPo.dateApproved = new Date();
                    if (adminId) updatedPo.approvedBy = adminId;
                }
                 if (targetStatus === 'Ordered' && po.status === 'Approved' && !updatedPo.dateOrdered) {
                    updatedPo.dateOrdered = new Date();
                }
                 if (targetStatus === 'Received' && po.status === 'Ordered' && !updatedPo.dateReceived) {
                    updatedPo.dateReceived = new Date();
                }
                if (targetStatus === 'Cancelled' && !updatedPo.dateCancelled) {
                    updatedPo.dateCancelled = new Date();
                }
                if (targetStatus === 'Draft' || targetStatus === 'Pending Approval') {
                    updatedPo.dateApproved = undefined;
                    updatedPo.approvedBy = undefined;
                    updatedPo.dateOrdered = undefined;
                    updatedPo.dateReceived = undefined;
                    updatedPo.dateCancelled = undefined;
                }
                updatedCount++;
                return updatedPo;
              }
            }
            return po;
          });
          return { 
              purchaseOrders: newPurchaseOrders.sort((a, b) => new Date(b.dateGenerated).getTime() - new Date(a.dateGenerated).getTime()),
              lastUpdated: new Date()
            };
        });
        return updatedCount;
      },

      deletePurchaseOrder: (poId) => {
        set((state) => ({
          purchaseOrders: state.purchaseOrders.filter((po) => po.id !== poId),
          lastUpdated: new Date()
        }));
      },
      
      deleteMultiplePurchaseOrders: (poIds: string[]) => {
        set((state) => ({
          purchaseOrders: state.purchaseOrders.filter((po) => !poIds.includes(po.id)),
          lastUpdated: new Date()
        }));
      },

      getPurchaseOrderById: (poId: string) => {
        return get().purchaseOrders.find(po => po.id === poId);
      },
      getPendingPurchaseOrdersCount: () => {
        return get().purchaseOrders.filter(po => po.status === 'Pending Approval' || po.status === 'Approved' || po.status === 'Ordered').length;
      },
      setPurchaseOrders: (purchaseOrders) => set({ 
          purchaseOrders: purchaseOrders.map(po => ({ 
              ...po, 
              dateGenerated: po.dateGenerated ? new Date(po.dateGenerated) : new Date(), 
              lastUpdated: po.lastUpdated ? new Date(po.lastUpdated) : new Date(), 
              dateApproved: po.dateApproved ? new Date(po.dateApproved) : undefined, 
              dateOrdered: po.dateOrdered ? new Date(po.dateOrdered) : undefined, 
              dateReceived: po.dateReceived ? new Date(po.dateReceived) : undefined, 
              dateCancelled: po.dateCancelled ? new Date(po.dateCancelled) : undefined 
          })).sort((a,b) => new Date(b.dateGenerated).getTime() - new Date(a.dateGenerated).getTime()),
          lastUpdated: new Date()
      }),
    }),
    {
      name: 'po-storage',
      storage: createJSONStorage(() => localStorage),
      serialize: (data) => {
        const { purchaseOrders, lastUpdated, ...restOfState } = data.state;
        const serializedState = {
          ...restOfState,
          purchaseOrders: purchaseOrders.map(po => ({
            ...po,
            dateGenerated: po.dateGenerated instanceof Date ? po.dateGenerated.toISOString() : String(po.dateGenerated),
            dateApproved: po.dateApproved instanceof Date ? po.dateApproved.toISOString() : po.dateApproved,
            dateOrdered: po.dateOrdered instanceof Date ? po.dateOrdered.toISOString() : po.dateOrdered,
            dateReceived: po.dateReceived instanceof Date ? po.dateReceived.toISOString() : po.dateReceived,
            dateCancelled: po.dateCancelled instanceof Date ? po.dateCancelled.toISOString() : po.dateCancelled,
            lastUpdated: po.lastUpdated instanceof Date ? po.lastUpdated.toISOString() : String(po.lastUpdated),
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
            purchaseOrders: Array.isArray(state.purchaseOrders) ? state.purchaseOrders.map((po: any) => ({
              ...po,
              dateGenerated: po.dateGenerated ? new Date(po.dateGenerated) : new Date(0),
              dateApproved: po.dateApproved ? new Date(po.dateApproved) : undefined,
              dateOrdered: po.dateOrdered ? new Date(po.dateOrdered) : undefined,
              dateReceived: po.dateReceived ? new Date(po.dateReceived) : undefined,
              dateCancelled: po.dateCancelled ? new Date(po.dateCancelled) : undefined,
              lastUpdated: po.lastUpdated ? new Date(po.lastUpdated) : new Date(0),
            })) : initialMockPurchaseOrders,
            lastUpdated: state.lastUpdated ? new Date(state.lastUpdated) : new Date(0),
          },
        };
      },
    }
  )
);

