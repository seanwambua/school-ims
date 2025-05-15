
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { PurchaseOrder, PurchaseOrderItem, PurchaseOrderStatus } from '@/lib/types';
import { generateId, getDisplayValue, prepareOptionalValueForStorage, prepareValueForStorage } from '@/lib/utils'; 
import { encryptedLocalStorage } from '@/lib/encryptedStateStorage';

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

const poDateFields = ['lastUpdated', 'dateGenerated', 'dateApproved', 'dateOrdered', 'dateReceived', 'dateCancelled'];


export const usePurchaseOrderStore = create(
  persist<PurchaseOrderState>(
    (set, get) => ({
      purchaseOrders: initialMockPurchaseOrders,
      lastUpdated: new Date(0),

      addPurchaseOrder: (poData) => {
        const newPurchaseOrder: PurchaseOrder = {
          ...poData,
          supplier: prepareOptionalValueForStorage(poData.supplier),
          notes: prepareOptionalValueForStorage(poData.notes),
          items: poData.items.map(item => ({
            ...item,
            itemName: prepareValueForStorage(item.itemName)!,
            description: prepareOptionalValueForStorage(item.description),
            unit: prepareOptionalValueForStorage(item.unit),
          })),
          id: generateId('po'),
          poNumber: prepareValueForStorage(`PO-${generateId('').split('-')[1]}`)!, 
          dateGenerated: new Date(),
          status: prepareValueForStorage('Draft') as PurchaseOrderStatus,
          createdBy: prepareValueForStorage(poData.createdBy)!,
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
            // ...updatedPOData, // Selective update
            supplier: prepareOptionalValueForStorage(updatedPOData.supplier),
            notes: prepareOptionalValueForStorage(updatedPOData.notes),
            items: updatedPOData.items.map(item => ({
                ...item,
                itemName: prepareValueForStorage(item.itemName)!,
                description: prepareOptionalValueForStorage(item.description),
                unit: prepareOptionalValueForStorage(item.unit),
            })),
            status: updatedPOData.status ? prepareValueForStorage(updatedPOData.status) as PurchaseOrderStatus : poToUpdate.status,
            createdBy: updatedPOData.createdBy ? prepareValueForStorage(updatedPOData.createdBy)! : poToUpdate.createdBy,
            dateGenerated: new Date(updatedPOData.dateGenerated), // Keep original if not changed?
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
              const updatedPo = { ...po, status: prepareValueForStorage(status) as PurchaseOrderStatus, lastUpdated: new Date() };
              if (status === 'Approved' && !po.dateApproved) {
                updatedPo.dateApproved = new Date();
                if (adminId) updatedPo.approvedBy = prepareValueForStorage(adminId);
              }
              if (status === 'Ordered' && getDisplayValue(po.status) === 'Approved' && !updatedPo.dateOrdered) {
                updatedPo.dateOrdered = new Date();
              }
              if (status === 'Received' && getDisplayValue(po.status) === 'Ordered' && !updatedPo.dateReceived) {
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
              const currentStatus = getDisplayValue(po.status) as PurchaseOrderStatus; // Decrypt for logic
              const allowedTargetStatuses = validTransitions[currentStatus] || [];
              if (allowedTargetStatuses.includes(targetStatus)) {
                const updatedPo = { ...po, status: prepareValueForStorage(targetStatus) as PurchaseOrderStatus, lastUpdated: new Date() };
                 if (targetStatus === 'Approved' && !po.dateApproved) {
                    updatedPo.dateApproved = new Date();
                    if (adminId) updatedPo.approvedBy = prepareValueForStorage(adminId);
                }
                 if (targetStatus === 'Ordered' && currentStatus === 'Approved' && !updatedPo.dateOrdered) {
                    updatedPo.dateOrdered = new Date();
                }
                 if (targetStatus === 'Received' && currentStatus === 'Ordered' && !updatedPo.dateReceived) {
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
        return get().purchaseOrders.filter(po => {
            const status = getDisplayValue(po.status);
            return status === 'Pending Approval' || status === 'Approved' || status === 'Ordered';
        }).length;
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
      storage: createJSONStorage(() => encryptedLocalStorage, {
        replacer: (key, value) => {
          if (poDateFields.includes(key) && value instanceof Date) {
            return value.toISOString();
          }
           if (key === 'purchaseOrders' && Array.isArray(value)) {
            return value.map(po => {
              const serializedPO = { ...po };
              poDateFields.forEach(dateKey => {
                if (po[dateKey] instanceof Date) {
                  serializedPO[dateKey] = po[dateKey].toISOString();
                }
              });
              return serializedPO;
            });
          }
          return value;
        },
        reviver: (key, value) => {
          if (poDateFields.includes(key) && typeof value === 'string') {
            const d = new Date(value);
            if (!isNaN(d.getTime())) return d;
            if (value === null || value === undefined) return undefined; 
          }
          if (key === 'purchaseOrders' && Array.isArray(value)) {
            return value.map((po: any) => {
              const revivedPO = { ...po };
              poDateFields.forEach(dateKey => {
                if (po[dateKey] && typeof po[dateKey] === 'string') {
                   const d = new Date(po[dateKey]);
                   if (!isNaN(d.getTime())) revivedPO[dateKey] = d;
                   else if (po[dateKey] === null || po[dateKey] === undefined) revivedPO[dateKey] = undefined;
                   else revivedPO[dateKey] = new Date(0);
                } else if (!po[dateKey] && (dateKey !== 'dateGenerated' && dateKey !== 'lastUpdated') ) { 
                    revivedPO[dateKey] = undefined;
                } else if (!po[dateKey]) {
                    revivedPO[dateKey] = new Date(0);
                }
              });
              return revivedPO;
            });
          }
          return value;
        },
      }),
      version: 1,
      migrate: (persistedState: unknown, version: number) => {
        console.log(`Migrating po-storage from version ${version}`);
        return persistedState as PurchaseOrderState;
      },
    }
  )
);

