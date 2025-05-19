import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Fulfillment, FulfillmentType, FulfillmentItem as FulfillmentItemTypePrisma } from '@prisma/client';
import type { FulfillmentItem as FulfillmentItemAppType, Requisition } from '@/lib/types'; // Assuming this is your enriched type
import { generateId } from '@/lib/utils';
import { encryptedLocalStorage } from '@/lib/encryptedStateStorage';
import { processApiFulfillment } from '../api/apiUtils'; // Import the processor

interface FulfillmentState {
  fulfillments: Fulfillment[]; // Use Prisma type for store's internal state
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;

  fetchFulfillments: () => Promise<void>;
  addFulfillment: (
    fulfillmentData: Omit<Fulfillment, 'id' | 'dateIssued' | 'updatedAt' | 'userId' | 'issuedToStaffId' | 'issuedToGradeId' | 'issuedById' | 'requisitionId'> & { items: Omit<FulfillmentItemTypePrisma, 'id' | 'fulfillmentId' | 'createdAt' | 'updatedAt'>[] },
    dateIssued?: Date
  ) => Promise<Fulfillment | null>;
  deleteFulfillment: (fulfillmentId: string) => Promise<boolean>;
  deleteMultipleFulfillments: (fulfillmentIds: string[]) => Promise<boolean>;
  getFulfillmentsByRequisitionId: (requisitionId: string) => Fulfillment[];
  getFulfillmentsByPeriod: (startDate: Date, endDate: Date, type?: FulfillmentType) => Fulfillment[];
  countFulfillmentsToday: (type?: FulfillmentType) => number;
  setFulfillments: (fulfillments: Fulfillment[]) => void;
}

const fulfillmentDateFields = ['updatedAt', 'dateIssued']; // Prisma uses updatedAt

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
          const response = await fetch('/api/fulfillments'); // Assuming this API endpoint exists
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Failed to fetch fulfillments' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
          }
          const data = await response.json();
          set({
            fulfillments: data.map(processApiFulfillment).sort((a: Fulfillment, b: Fulfillment) => new Date(b.dateIssued).getTime() - new Date(a.dateIssued).getTime()),
            isLoading: false,
            lastUpdated: new Date()
          });
        } catch (error: any) {
          console.error("Failed to fetch fulfillments:", error);
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
        }
      },

      addFulfillment: async (fulfillmentData, dateIssued) => {
        set({ isLoading: true, error: null });
        // TODO: Get actual current user ID from auth
        const currentUserId = "system-placeholder-user";

        const payload = {
          ...fulfillmentData,
          dateIssued: dateIssued || new Date(),
          userId: currentUserId,
        };

        try {
          const response = await fetch('/api/fulfillments', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Failed to add fulfillment' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
          }
          const newFulfillment = await response.json();
          const processedNewFulfillment = processApiFulfillment(newFulfillment);
          set((state) => ({
            fulfillments: [processedNewFulfillment, ...state.fulfillments].sort((a,b) => new Date(b.dateIssued).getTime() - new Date(a.dateIssued).getTime()),
            isLoading: false,
            lastUpdated: new Date()
          }));
          return processedNewFulfillment;
        } catch (error: any) {
          console.error("Failed to add fulfillment:", error);
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
          return null;
        }
      },

      deleteFulfillment: async (fulfillmentId) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch(`/api/fulfillments/${fulfillmentId}`, { method: 'DELETE' });
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Failed to delete fulfillment' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
          }
          set((state) => ({
            fulfillments: state.fulfillments.filter((f) => f.id !== fulfillmentId),
            isLoading: false,
            lastUpdated: new Date()
          }));
          return true;
        } catch (error: any) {
          console.error("Failed to delete fulfillment:", error);
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
          return false;
        }
      },

      deleteMultipleFulfillments: async (fulfillmentIds) => {
        set({ isLoading: true, error: null });
        let allSuccessful = true;
        let successfullyDeletedIds: string[] = [];
        let cumulativeError = "";

        for (const fulfillmentId of fulfillmentIds) {
            try {
                const response = await fetch(`/api/fulfillments/${fulfillmentId}`, { method: 'DELETE' });
                if (!response.ok) {
                    allSuccessful = false;
                    const errorData = await response.json().catch(() => ({ message: `Failed to delete fulfillment ${fulfillmentId}`}));
                    const errorMessage = `Fulfillment ID ${fulfillmentId}: ${errorData.message || response.statusText}`;
                    console.error(errorMessage);
                    cumulativeError = cumulativeError ? `${cumulativeError}; ${errorMessage}` : errorMessage;
                } else {
                     successfullyDeletedIds.push(fulfillmentId);
                }
            } catch (error: any) {
                allSuccessful = false;
                const errorMessage = `Fulfillment ID ${fulfillmentId} (local error): ${error.message}`;
                console.error(errorMessage, error);
                cumulativeError = cumulativeError ? `${cumulativeError}; ${errorMessage}` : errorMessage;
            }
        }
         if(successfullyDeletedIds.length > 0){
            set(state => ({
                fulfillments: state.fulfillments.filter(f => !successfullyDeletedIds.includes(f.id)),
            }));
        }
        set({ isLoading: false, error: cumulativeError || null, lastUpdated: new Date() });
        return allSuccessful;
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
          fulfillments: fulfillments.map(processApiFulfillment).sort((a,b) => new Date(b.dateIssued).getTime() - new Date(a.dateIssued).getTime()),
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
              // Ensure items are serialized correctly if they contain dates or complex objects
              if (Array.isArray(f.items)) {
                serializedF.items = f.items.map((item: any) => ({
                  ...item,
                  // Add any date serialization for FulfillmentItem here if needed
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
                } else if (!f[dateKey]) {
                  revivedF[dateKey] = new Date(0);
                }
              });
              // Ensure items are revived correctly
              if (Array.isArray(f.items)) {
                revivedF.items = f.items.map((item: any) => ({
                  ...item,
                  // Add any date deserialization for FulfillmentItem here
                }));
              }
              return revivedF;
            });
          }
          return value;
        },
      }),
      version: 2, // Incremented version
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