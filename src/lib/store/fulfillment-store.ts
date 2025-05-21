
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Fulfillment, FulfillmentType, FulfillmentItem as FulfillmentItemTypePrisma } from '@prisma/client'; // Using Prisma types as base
import type { FulfillmentItem as FulfillmentItemAppType, Requisition } from '@/lib/types';
import { generateId } from '@/lib/utils';
import { encryptedLocalStorage } from '@/lib/encryptedStateStorage';

const fulfillmentDateFields = ['updatedAt', 'dateIssued', 'createdAt']; // Added createdAt

interface FulfillmentState {
  fulfillments: Fulfillment[];
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;

  fetchFulfillments: () => Promise<void>;
  addFulfillment: (
    fulfillmentData: Omit<Fulfillment, 'id' | 'dateIssued' | 'updatedAt' | 'createdAt' | 'userId' | 'issuedToStaffId' | 'issuedToGradeId' | 'issuedById' | 'requisitionId'> & { items: Array<Omit<FulfillmentItemTypePrisma, 'id'|'fulfillmentId'|'createdAt'|'updatedAt'>> },
    dateIssued?: Date
  ) => Fulfillment | null;
  deleteFulfillment: (fulfillmentId: string) => boolean;
  deleteMultipleFulfillments: (fulfillmentIds: string[]) => boolean;
  getFulfillmentsByRequisitionId: (requisitionId: string) => Fulfillment[];
  getFulfillmentsByPeriod: (startDate: Date, endDate: Date, type?: FulfillmentType) => Fulfillment[];
  countFulfillmentsToday: (type?: FulfillmentType) => number;
  setFulfillments: (fulfillments: Fulfillment[]) => void;
}

export const useFulfillmentStore = create(
  persist<FulfillmentState>(
    (set, get) => ({
      fulfillments: [],
      isLoading: false,
      error: null,
      lastUpdated: null,

      fetchFulfillments: async () => {
        set({ isLoading: false, lastUpdated: new Date() });
      },

      addFulfillment: (fulfillmentData, dateIssued) => {
        try {
          const now = new Date();
          const currentUserId = "local-user"; // Placeholder

          const newFulfillment: Fulfillment = {
            id: generateId('ful'),
            issuedToType: fulfillmentData.issuedToType,
            issuedToStaffId: fulfillmentData.issuedToType === 'Staff' ? fulfillmentData.recipientId : null,
            issuedToGradeId: fulfillmentData.issuedToType === 'Grade' ? fulfillmentData.recipientId : null,
            issuedById: currentUserId,
            type: fulfillmentData.type,
            requisitionId: fulfillmentData.requisitionId || null,
            notes: fulfillmentData.notes || null,
            dateIssued: dateIssued || now,
            userId: currentUserId,
            createdAt: now,
            updatedAt: now,
            items: fulfillmentData.items.map(item => ({
              id: generateId('fulitem'),
              fulfillmentId: '', // Will be set once main fulfillment is created
              inventoryItemId: item.inventoryItemId,
              itemName: item.itemName,
              quantityIssued: item.quantityIssued,
              createdAt: now,
              updatedAt: now,
            })),
          };
          newFulfillment.items.forEach(item => item.fulfillmentId = newFulfillment.id);

          set((state) => ({
            fulfillments: [...state.fulfillments, newFulfillment].sort((a,b) => new Date(b.dateIssued).getTime() - new Date(a.dateIssued).getTime()),
            isLoading: false,
            error: null,
            lastUpdated: new Date()
          }));
          return newFulfillment;
        } catch (e) {
            console.error("Error adding fulfillment locally:", e);
            set({ error: "Failed to add fulfillment locally" });
            return null;
        }
      },

      deleteFulfillment: (fulfillmentId) => {
        try {
          set((state) => ({
            fulfillments: state.fulfillments.filter((f) => f.id !== fulfillmentId),
            isLoading: false,
            error: null,
            lastUpdated: new Date()
          }));
          return true;
        } catch (e) {
            console.error("Error deleting fulfillment locally:", e);
            set({ error: "Failed to delete fulfillment locally" });
            return false;
        }
      },

      deleteMultipleFulfillments: (fulfillmentIds) => {
        try {
            set(state => ({
                fulfillments: state.fulfillments.filter(f => !fulfillmentIds.includes(f.id)),
                isLoading: false,
                error: null,
                lastUpdated: new Date()
            }));
            return true;
        } catch (e) {
            console.error("Error deleting multiple fulfillments locally:", e);
            set({ error: "Failed to delete multiple fulfillments locally" });
            return false;
        }
      },

      getFulfillmentsByRequisitionId: (requisitionId: string) => {
        return get().fulfillments.filter(f => f.requisitionId === requisitionId);
      },
      getFulfillmentsByPeriod: (startDate, endDate, type) => {
        return get().fulfillments.filter(fulfillment => {
          const fulfillmentDate = new Date(fulfillment.dateIssued);
          const typeMatch = type ? fulfillment.type === type : true;
          return fulfillmentDate >= startDate && fulfillmentDate <= endDate && typeMatch;
        });
      },
      countFulfillmentsToday: (type) => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);
        return get().getFulfillmentsByPeriod(today, tomorrow, type).length;
      },
      setFulfillments: (fulfillments) => set({
          fulfillments: fulfillments.sort((a,b) => new Date(b.dateIssued).getTime() - new Date(a.dateIssued).getTime()),
          isLoading: false,
          error: null,
          lastUpdated: new Date()
      }),
    }),
    {
      name: 'fulfillment-storage',
      storage: createJSONStorage(() => encryptedLocalStorage, {
        replacer: (key, value) => {
          if (fulfillmentDateFields.includes(key) && value instanceof Date) {
            return value.toISOString();
          }
          if (key === 'fulfillments' && Array.isArray(value)) {
            return value.map(f => {
              const serializedF = { ...f };
              fulfillmentDateFields.forEach(dateKey => {
                 if (f[dateKey] instanceof Date) {
                  serializedF[dateKey] = f[dateKey].toISOString();
                }
              });
              if (Array.isArray(f.items)) {
                serializedF.items = f.items.map((item: any) => ({
                  ...item,
                  createdAt: item.createdAt instanceof Date ? item.createdAt.toISOString() : item.createdAt,
                  updatedAt: item.updatedAt instanceof Date ? item.updatedAt.toISOString() : item.updatedAt,
                }));
              }
              return serializedF;
            });
          }
          return value;
        },
        reviver: (key, value) => {
          if (fulfillmentDateFields.includes(key) && typeof value === 'string') {
            const d = new Date(value);
            if (!isNaN(d.getTime())) return d;
          }
          if (key === 'fulfillments' && Array.isArray(value)) {
            return value.map((f: any) => {
              const revivedF = { ...f };
              fulfillmentDateFields.forEach(dateKey => {
                if (f[dateKey] && typeof f[dateKey] === 'string') {
                  const d = new Date(f[dateKey]);
                  if (!isNaN(d.getTime())) revivedF[dateKey] = d;
                  else revivedF[dateKey] = new Date(0);
                } else {
                   revivedF[dateKey] = new Date(0);
                }
              });
              if (Array.isArray(f.items)) {
                revivedF.items = f.items.map((item: any) => ({
                  ...item,
                  createdAt: item.createdAt && typeof item.createdAt === 'string' ? new Date(item.createdAt) : new Date(0),
                  updatedAt: item.updatedAt && typeof item.updatedAt === 'string' ? new Date(item.updatedAt) : new Date(0),
                }));
              }
              return revivedF;
            });
          }
          return value;
        },
      }),
      version: 3, 
      migrate: (persistedState: unknown, version: number) => {
        console.log(`Migrating fulfillment-storage from version ${version}`);
        return persistedState as FulfillmentState;
      },
    }
  )
);

if (typeof window !== 'undefined') {
  useFulfillmentStore.getState().fetchFulfillments();
}
