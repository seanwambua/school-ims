
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { PurchaseOrder as PrismaPurchaseOrder, PurchaseOrderItem as PrismaPurchaseOrderItem, PurchaseOrderStatus, Supplier, StaffMember, Item as InventoryItem } from '@prisma/client';
import type { PurchaseOrderFormValues } from '@/lib/schemas';
import { generateId, getDisplayValue } from '../utils';
import { encryptedLocalStorage } from '@/lib/encryptedStateStorage';

export interface PurchaseOrder extends Omit<PrismaPurchaseOrder, 'items' | 'supplier' | 'createdBy' | 'approvedBy'> {
  items: PurchaseOrderItem[];
  supplier?: Supplier | null;
  createdBy?: StaffMember | null; // Made optional for local storage
  approvedBy?: StaffMember | null;
}
export interface PurchaseOrderItem extends Omit<PrismaPurchaseOrderItem, 'inventoryItem' | 'purchaseOrder'> {
  inventoryItem?: InventoryItem | null;
}

const poDateFields = ['createdAt', 'updatedAt', 'dateGenerated', 'dateApproved', 'dateOrdered', 'dateReceived', 'dateCancelled'];

interface PurchaseOrderState {
  purchaseOrders: PurchaseOrder[];
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;

  fetchPurchaseOrders: () => Promise<void>;
  addPurchaseOrder: (poData: PurchaseOrderFormValues) => PurchaseOrder | null;
  updatePurchaseOrder: (poId: string, updatedData: Partial<PurchaseOrderFormValues>) => boolean;
  updatePurchaseOrderStatus: (poId: string, status: PurchaseOrderStatus, adminUserId?: string) => boolean;
  batchUpdatePurchaseOrderStatus: (poIds: string[], targetStatus: PurchaseOrderStatus, adminUserId?: string) => number;
  deletePurchaseOrder: (poId: string) => boolean;
  deleteMultiplePurchaseOrders: (poIds: string[]) => boolean;
  getPurchaseOrderById: (poId: string) => PurchaseOrder | undefined;
  getPendingPurchaseOrdersCount: () => number;
  setPurchaseOrders: (purchaseOrders: PurchaseOrder[]) => void;
}


export const usePurchaseOrderStore = create(
  persist<PurchaseOrderState>(
    (set, get) => ({
      purchaseOrders: [],
      isLoading: false,
      error: null,
      lastUpdated: null,

      fetchPurchaseOrders: async () => {
        set({ isLoading: false, lastUpdated: new Date() });
      },

      addPurchaseOrder: (poData) => {
        try {
            const now = new Date();
            const currentUserId = "local-user"; // Placeholder

            const newPurchaseOrder: PurchaseOrder = {
                id: generateId('po'),
                poNumber: `PO-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
                supplierId: poData.supplierId || null,
                notes: poData.notes || null,
                status: 'Draft',
                userId: currentUserId,
                createdById: currentUserId, // Placeholder
                approvedById: null,
                totalAmount: null, // Calculate if needed, or set later
                dateGenerated: now,
                dateApproved: null,
                dateOrdered: null,
                dateReceived: null,
                dateCancelled: null,
                createdAt: now,
                updatedAt: now,
                items: poData.items.map(item => ({
                    id: generateId('poitem'),
                    purchaseOrderId: '', // Will be set
                    inventoryItemId: item.itemId || null,
                    itemName: item.itemName,
                    itemDescription: item.description || null,
                    itemUnit: item.unit || null,
                    quantity: item.quantity,
                    unitPrice: null, // Not handled in form
                    totalPrice: null, // Not handled in form
                    createdAt: now,
                    updatedAt: now,
                })),
            };
            newPurchaseOrder.items.forEach(item => item.purchaseOrderId = newPurchaseOrder.id);
            
            // Placeholder for populating supplier/createdBy if needed from settings store
            if (newPurchaseOrder.supplierId) {
                // const supplier = useSettingsStore.getState().getSupplierById(newPurchaseOrder.supplierId);
                // if(supplier) newPurchaseOrder.supplier = supplier;
            }
            // newPurchaseOrder.createdBy = useSettingsStore.getState().getStaffMemberById(currentUserId); // Example

            set((state) => ({
                purchaseOrders: [...state.purchaseOrders, newPurchaseOrder].sort((a,b) => new Date(b.dateGenerated).getTime() - new Date(a.dateGenerated).getTime()),
                lastUpdated: new Date(),
                error: null,
            }));
            return newPurchaseOrder;
        } catch (e) {
            console.error("Error adding PO locally:", e);
            set({ error: "Failed to add PO locally" });
            return null;
        }
      },
      
      updatePurchaseOrder: (poId, updatedData) => {
        try {
            set(state => ({
                purchaseOrders: state.purchaseOrders.map(po => {
                    if (po.id === poId) {
                        const updatedPO = { ...po, ...updatedData, updatedAt: new Date() };
                        if (updatedData.items) {
                            updatedPO.items = updatedData.items.map(item => ({
                                ...item,
                                id: item.itemId || generateId('poitem-upd'), // Use existing item ID from form if any, else generate
                                purchaseOrderId: poId,
                                inventoryItemId: item.itemId || null,
                                createdAt: po.items.find(oldItem => oldItem.itemName === item.itemName)?.createdAt || new Date(),
                                updatedAt: new Date(),
                                unitPrice: null, 
                                totalPrice: null,
                            }));
                        }
                        if (updatedData.supplierId !== undefined) {
                             updatedPO.supplierId = updatedData.supplierId;
                             // updatedPO.supplier = useSettingsStore.getState().getSupplierById(updatedData.supplierId) || null;
                        }
                        // When amending, PO status should revert to Draft
                        updatedPO.status = 'Draft';
                        updatedPO.dateApproved = null;
                        updatedPO.approvedById = null;
                        updatedPO.dateOrdered = null;
                        updatedPO.dateReceived = null;
                        updatedPO.dateCancelled = null;

                        return updatedPO;
                    }
                    return po;
                }).sort((a,b) => new Date(b.dateGenerated).getTime() - new Date(a.dateGenerated).getTime()),
                lastUpdated: new Date(),
                error: null,
            }));
            return true;
        } catch (e) {
            console.error("Error updating PO locally:", e);
            set({ error: "Failed to update PO locally" });
            return false;
        }
      },

      updatePurchaseOrderStatus: (poId, status, adminUserId) => {
        try {
            set(state => ({
                purchaseOrders: state.purchaseOrders.map(po => {
                    if (po.id === poId) {
                        const updatedPO: PurchaseOrder = { ...po, status, updatedAt: new Date() };
                        const currentAdminUserId = adminUserId || 'system-admin'; // Placeholder

                        if (status === 'Approved' && !po.dateApproved) {
                            updatedPO.dateApproved = new Date();
                            updatedPO.approvedById = currentAdminUserId;
                        }
                        if (status === 'Ordered' && po.status === 'Approved' && !po.dateOrdered) {
                            updatedPO.dateOrdered = new Date();
                        }
                        if (status === 'Received' && po.status === 'Ordered' && !po.dateReceived) {
                            updatedPO.dateReceived = new Date();
                            // Logic to update inventory stock would go here if this were API backed
                        }
                        if (status === 'Cancelled' && !po.dateCancelled) {
                            updatedPO.dateCancelled = new Date();
                        }
                        if (status === 'Draft' || status === 'Pending Approval') {
                            updatedPO.dateApproved = null;
                            updatedPO.approvedById = null;
                            updatedPO.dateOrdered = null;
                            updatedPO.dateReceived = null;
                            updatedPO.dateCancelled = null;
                        }
                        return updatedPO;
                    }
                    return po;
                }).sort((a,b) => new Date(b.dateGenerated).getTime() - new Date(a.dateGenerated).getTime()),
                lastUpdated: new Date(),
                error: null,
            }));
            return true;
        } catch (e) {
            console.error("Error updating PO status locally:", e);
            set({ error: "Failed to update PO status locally" });
            return false;
        }
      },
      
      batchUpdatePurchaseOrderStatus: (poIds, targetStatus, adminUserId) => {
        let successCount = 0;
        try {
            set(state => ({
                purchaseOrders: state.purchaseOrders.map(po => {
                    if (poIds.includes(po.id)) {
                        // Add logic to check if status transition is valid
                        const currentStatus = getDisplayValue(po.status) as PurchaseOrderStatus;
                        let canUpdate = false;
                        if (targetStatus === 'Approved' && (currentStatus === 'Draft' || currentStatus === 'Pending Approval')) canUpdate = true;
                        else if (targetStatus === 'Ordered' && currentStatus === 'Approved') canUpdate = true;
                        else if (targetStatus === 'Received' && currentStatus === 'Ordered') canUpdate = true;
                        else if (targetStatus === 'Cancelled' && !['Received', 'Cancelled'].includes(currentStatus)) canUpdate = true;

                        if(canUpdate){
                            successCount++;
                            const updatedPO: PurchaseOrder = { ...po, status: targetStatus, updatedAt: new Date() };
                             const currentAdminUserId = adminUserId || 'system-admin';
                            if (targetStatus === 'Approved' && !po.dateApproved) { updatedPO.dateApproved = new Date(); updatedPO.approvedById = currentAdminUserId; }
                            if (targetStatus === 'Ordered' && currentStatus === 'Approved' && !po.dateOrdered) { updatedPO.dateOrdered = new Date(); }
                            if (targetStatus === 'Received' && currentStatus === 'Ordered' && !po.dateReceived) { updatedPO.dateReceived = new Date(); /* Stock update would go here */ }
                            if (targetStatus === 'Cancelled' && !po.dateCancelled) { updatedPO.dateCancelled = new Date(); }
                            return updatedPO;
                        }
                    }
                    return po;
                }).sort((a,b) => new Date(b.dateGenerated).getTime() - new Date(a.dateGenerated).getTime()),
                lastUpdated: new Date(),
                error: null,
            }));
        } catch (e) {
            console.error("Error batch updating PO statuses locally:", e);
            set({ error: "Failed to batch update PO statuses locally" });
        }
        return successCount;
      },

      deletePurchaseOrder: (poId) => {
         try {
            set(state => ({
                purchaseOrders: state.purchaseOrders.filter(po => po.id !== poId),
                lastUpdated: new Date(),
                error: null,
            }));
            return true;
        } catch (e) {
            console.error("Error deleting PO locally:", e);
            set({ error: "Failed to delete PO locally" });
            return false;
        }
      },
      
      deleteMultiplePurchaseOrders: (poIds) => {
        try {
            set(state => ({
                purchaseOrders: state.purchaseOrders.filter(po => !poIds.includes(po.id)),
                lastUpdated: new Date(),
                error: null,
            }));
            return true;
        } catch (e) {
            console.error("Error deleting multiple POs locally:", e);
            set({ error: "Failed to delete multiple POs locally" });
            return false;
        }
      },

      getPurchaseOrderById: (poId: string) => {
        return get().purchaseOrders.find(po => po.id === poId);
      },
      getPendingPurchaseOrdersCount: () => {
        return get().purchaseOrders.filter(po => {
            const status = getDisplayValue(po.status) as PurchaseOrderStatus;
            return status === 'Pending Approval' || status === 'Approved' || status === 'Ordered';
        }).length;
      },
      setPurchaseOrders: (purchaseOrders) => set({ 
          purchaseOrders: purchaseOrders.sort((a,b) => new Date(b.dateGenerated).getTime() - new Date(a.dateGenerated).getTime()),
          isLoading: false,
          error: null,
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
               if (Array.isArray(po.items)) {
                serializedPO.items = po.items.map((item: any) => ({
                  ...item,
                  createdAt: item.createdAt instanceof Date ? item.createdAt.toISOString() : item.createdAt,
                  updatedAt: item.updatedAt instanceof Date ? item.updatedAt.toISOString() : item.updatedAt,
                }));
              }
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
                } else if (!po[dateKey] && ['dateGenerated', 'createdAt', 'updatedAt'].includes(dateKey)) {
                    revivedPO[dateKey] = new Date(0);
                } else if (!po[dateKey]) { // Optional dates
                    revivedPO[dateKey] = undefined;
                }
              });
              if (Array.isArray(po.items)) {
                revivedPO.items = po.items.map((item: any) => ({
                  ...item,
                  createdAt: item.createdAt && typeof item.createdAt === 'string' ? new Date(item.createdAt) : new Date(0),
                  updatedAt: item.updatedAt && typeof item.updatedAt === 'string' ? new Date(item.updatedAt) : new Date(0),
                }));
              }
              return revivedPO;
            });
          }
          return value;
        },
      }),
      version: 2,
      migrate: (persistedState: unknown, version: number) => {
        console.log(`Migrating po-storage from version ${version}`);
        return persistedState as PurchaseOrderState;
      },
    }
));

if (typeof window !== 'undefined') {
  usePurchaseOrderStore.getState().fetchPurchaseOrders();
}
