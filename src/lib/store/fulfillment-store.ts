
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Fulfillment, FulfillmentType } from '@/lib/types';
import { generateId } from '@/lib/utils';

const initialMockFulfillments: Fulfillment[] = [];

interface FulfillmentState {
  fulfillments: Fulfillment[];
  addFulfillment: (fulfillmentData: Omit<Fulfillment, 'id' | 'dateIssued' | 'lastUpdated'>, dateIssued?: Date) => Fulfillment;
  deleteFulfillment: (fulfillmentId: string) => void; 
  deleteMultipleFulfillments: (fulfillmentIds: string[]) => void;
  getFulfillmentsByPeriod: (startDate: Date, endDate: Date, type?: FulfillmentType) => Fulfillment[];
  countFulfillmentsToday: (type?: FulfillmentType) => number;
  // For sync
  setFulfillments: (fulfillments: Fulfillment[]) => void;
}

export const useFulfillmentStore = create(
  persist<FulfillmentState>(
    (set, get) => ({
      fulfillments: initialMockFulfillments,

      addFulfillment: (fulfillmentData, dateIssued) => {
        const newFulfillment: Fulfillment = {
          ...fulfillmentData,
          id: generateId('fulfill'),
          dateIssued: dateIssued || new Date(),
          lastUpdated: new Date(), // Set lastUpdated on creation
        };
        set((state) => ({ fulfillments: [newFulfillment, ...state.fulfillments].sort((a,b) => new Date(b.dateIssued).getTime() - new Date(a.dateIssued).getTime()) }));
        return newFulfillment;
      },

      deleteFulfillment: (fulfillmentId) => {
        set((state) => ({
          fulfillments: state.fulfillments.filter((fulfillment) => fulfillment.id !== fulfillmentId),
        }));
      },

      deleteMultipleFulfillments: (fulfillmentIds) => {
        set((state) => ({
          fulfillments: state.fulfillments.filter((fulfillment) => !fulfillmentIds.includes(fulfillment.id)),
        }));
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
      // For sync
      setFulfillments: (fulfillments) => set({ fulfillments: fulfillments.sort((a,b) => new Date(b.dateIssued).getTime() - new Date(a.dateIssued).getTime()) }),
    }),
    {
      name: 'fulfillment-storage',
      storage: createJSONStorage(() => localStorage),
      serialize: (data) => {
        return JSON.stringify({
          ...data,
          state: {
            ...data.state,
            fulfillments: data.state.fulfillments.map(fulfillment => ({
              ...fulfillment,
              dateIssued: fulfillment.dateIssued instanceof Date ? fulfillment.dateIssued.toISOString() : fulfillment.dateIssued,
              lastUpdated: fulfillment.lastUpdated instanceof Date ? fulfillment.lastUpdated.toISOString() : fulfillment.lastUpdated,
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
            fulfillments: Array.isArray(state.fulfillments) ? state.fulfillments.map((fulfillment: Fulfillment & { dateIssued: string | Date, lastUpdated: string | Date }) => ({
              ...fulfillment,
              dateIssued: new Date(fulfillment.dateIssued),
              lastUpdated: new Date(fulfillment.lastUpdated),
            })) : initialMockFulfillments,
          },
        };
      },
    }
  )
);

