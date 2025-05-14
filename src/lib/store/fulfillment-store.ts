
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Fulfillment, FulfillmentType, FulfillmentItem } from '@/lib/types';
import { generateId } from '@/lib/utils';

const initialMockFulfillments: Fulfillment[] = [];

interface FulfillmentState {
  fulfillments: Fulfillment[];
  lastUpdated: Date;
  addFulfillment: (fulfillmentData: Omit<Fulfillment, 'id' | 'dateIssued' | 'lastUpdated'>, dateIssued?: Date) => Fulfillment;
  deleteFulfillment: (fulfillmentId: string) => void; 
  deleteMultipleFulfillments: (fulfillmentIds: string[]) => void;
  getFulfillmentsByRequisitionId: (requisitionId: string) => Fulfillment[];
  getFulfillmentsByPeriod: (startDate: Date, endDate: Date, type?: FulfillmentType) => Fulfillment[];
  countFulfillmentsToday: (type?: FulfillmentType) => number;
  setFulfillments: (fulfillments: Fulfillment[]) => void;
}

export const useFulfillmentStore = create(
  persist<FulfillmentState>(
    (set, get) => ({
      fulfillments: initialMockFulfillments,
      lastUpdated: new Date(0),

      addFulfillment: (fulfillmentData, dateIssued) => {
        const newFulfillment: Fulfillment = {
          ...fulfillmentData,
          id: generateId('fulfill'),
          items: Array.isArray(fulfillmentData.items) ? fulfillmentData.items.map(item => ({ ...item })) : [], // Ensure items array is correctly structured
          dateIssued: dateIssued || new Date(),
          lastUpdated: new Date(),
        };
        set((state) => ({ 
            fulfillments: [newFulfillment, ...state.fulfillments].sort((a,b) => new Date(b.dateIssued).getTime() - new Date(a.dateIssued).getTime()),
            lastUpdated: new Date()
        }));
        return newFulfillment;
      },

      deleteFulfillment: (fulfillmentId) => {
        set((state) => ({
          fulfillments: state.fulfillments.filter((fulfillment) => fulfillment.id !== fulfillmentId),
          lastUpdated: new Date()
        }));
      },

      deleteMultipleFulfillments: (fulfillmentIds) => {
        set((state) => ({
          fulfillments: state.fulfillments.filter((fulfillment) => !fulfillmentIds.includes(fulfillment.id)),
          lastUpdated: new Date()
        }));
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
          fulfillments: fulfillments.map(f => ({
              ...f, 
              items: Array.isArray(f.items) ? f.items.map(item => ({...item })) : [], // Ensure items are correctly mapped
              dateIssued: f.dateIssued ? new Date(f.dateIssued) : new Date(), 
              lastUpdated: f.lastUpdated ? new Date(f.lastUpdated) : new Date()
          })).sort((a,b) => new Date(b.dateIssued).getTime() - new Date(a.dateIssued).getTime()),
          lastUpdated: new Date()
      }),
    }),
    {
      name: 'fulfillment-storage',
      storage: createJSONStorage(() => localStorage),
      serialize: (data) => {
        const { fulfillments, lastUpdated, ...restOfState } = data.state;
        const serializedState = {
          ...restOfState,
          fulfillments: fulfillments.map(fulfillment => ({
            ...fulfillment,
            items: Array.isArray(fulfillment.items) ? fulfillment.items.map(item => ({...item })) : [], // Serialize items
            dateIssued: fulfillment.dateIssued instanceof Date ? fulfillment.dateIssued.toISOString() : String(fulfillment.dateIssued),
            lastUpdated: fulfillment.lastUpdated instanceof Date ? fulfillment.lastUpdated.toISOString() : String(fulfillment.lastUpdated),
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
            fulfillments: Array.isArray(state.fulfillments) ? state.fulfillments.map((fulfillment: any) => ({
              ...fulfillment,
              items: Array.isArray(fulfillment.items) ? fulfillment.items.map((item: any) => ({...item})) : [], // Deserialize items
              dateIssued: fulfillment.dateIssued ? new Date(fulfillment.dateIssued) : new Date(0),
              lastUpdated: fulfillment.lastUpdated ? new Date(fulfillment.lastUpdated) : new Date(0),
            })) : initialMockFulfillments,
            lastUpdated: state.lastUpdated ? new Date(state.lastUpdated) : new Date(0),
          },
        };
      },
    }
  )
);

