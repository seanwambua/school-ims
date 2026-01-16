
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Fulfillment, FulfillmentType, FulfillmentItem as FulfillmentItemTypePrisma, StaffMember, Grade } from '@prisma/client';
import type { Requisition } from '@/lib/types';
import { generateId } from '@/lib/utils';
import { useInventoryStore } from './inventory-store';
import { useRequisitionStore } from './requisition-store';

const fulfillmentDateFields = ['updatedAt', 'dateIssued', 'createdAt'];

interface FulfillmentState {
  fulfillments: Fulfillment[];
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;

  fetchFulfillments: () => Promise<void>;
  addFulfillment: (
    fulfillmentData: {
      items: Array<Omit<FulfillmentItemTypePrisma, 'id'|'fulfillmentId'|'createdAt'|'updatedAt'>>;
      recipientId: string;
      issuedToType: 'Staff' | 'Grade';
      type: FulfillmentType;
      requisitionId?: string;
      notes?: string;
    },
    dateIssued?: Date
  ) => Promise<Fulfillment | null>;
  deleteFulfillment: (fulfillmentId: string) => Promise<boolean>;
  deleteMultipleFulfillments: (fulfillmentIds: string[]) => Promise<boolean>;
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
        set({ isLoading: true, error: null });
        try {
          const response = await fetch('/api/fulfillments');
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Failed to fetch fulfillments' }));
            throw new Error(errorData.message);
          }
          const fulfillments = await response.json();
          set({ 
            fulfillments: fulfillments.sort((a: Fulfillment,b: Fulfillment) => new Date(b.dateIssued).getTime() - new Date(a.dateIssued).getTime()),
            isLoading: false,
            lastUpdated: new Date()
          });
        } catch (error: any) {
          console.error("Error fetching fulfillments:", error);
          set({ isLoading: false, error: error.message });
        }
      },

      addFulfillment: async (fulfillmentData, dateIssued) => {
        set({ isLoading: true, error: null });
        try {
            const response = await fetch('/api/fulfillments', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...fulfillmentData, dateIssued }),
            });
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ message: 'Failed to record fulfillment' }));
                throw new Error(errorData.message);
            }
            const newFulfillment = await response.json();
            
            // Refetch all related data to ensure consistency after the API transaction
            await get().fetchFulfillments();
            await useInventoryStore.getState().fetchItems();
            if (newFulfillment.requisitionId) {
                await useRequisitionStore.getState().fetchRequisitions();
            }

            set({ isLoading: false });
            return newFulfillment;
        } catch (error: any) {
            console.error("Error adding fulfillment:", error);
            set({ isLoading: false, error: error.message });
            return null;
        }
      },

      deleteFulfillment: async (fulfillmentId) => {
        set({ isLoading: true, error: null });
        try {
            const response = await fetch(`/api/fulfillments/${fulfillmentId}`, { method: 'DELETE' });
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ message: 'Failed to delete fulfillment' }));
                throw new Error(errorData.message);
            }
            
            // Refetch all related data to ensure consistency after stock reversion and status updates
            await get().fetchFulfillments();
            await useInventoryStore.getState().fetchItems();
            // We need to fetch requisitions in case its status was reverted
            await useRequisitionStore.getState().fetchRequisitions();
            
            set({ isLoading: false });
            return true;
        } catch (error: any) {
            console.error("Error deleting fulfillment:", error);
            set({ isLoading: false, error: error.message });
            return false;
        }
      },

      deleteMultipleFulfillments: async (fulfillmentIds) => {
        set({ isLoading: true, error: null });
        let allSucceeded = true;
        try {
          // This executes deletes sequentially. For true parallel, Promise.all would be used.
          for (const id of fulfillmentIds) {
            const success = await get().deleteFulfillment(id);
            if (!success) {
                allSucceeded = false;
                // The error from deleteFulfillment is already set in the store state.
                // Stop here to prevent further failures.
                break;
            }
          }
        } catch (error: any) {
          allSucceeded = false;
          console.error("Error in batch deleting fulfillments:", error);
          set({ isLoading: false, error: error.message });
        }
        set({ isLoading: false });
        return allSucceeded;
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
      storage: createJSONStorage(() => localStorage, { 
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
      version: 4, 
      migrate: (persistedState: unknown, version: number) => {
        console.log(`Migrating fulfillment-storage from version ${version} to 4 (API integration).`);
        const state = persistedState as FulfillmentState;
        // Basic migration: just return state. A more complex one might clear API-fetched data.
        return { ...state, isLoading: false, error: null };
      },
    }
  )
);
