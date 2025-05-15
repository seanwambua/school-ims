
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Fulfillment, FulfillmentType, FulfillmentItem } from '@/lib/types';
import { generateId } from '@/lib/utils';
import { encryptedLocalStorage } from '@/lib/encryptedStateStorage';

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

const fulfillmentDateFields = ['lastUpdated', 'dateIssued'];

export const useFulfillmentStore = create(
  persist<FulfillmentState>(
    (set, get) => ({
      fulfillments: initialMockFulfillments,
      lastUpdated: new Date(0),

      addFulfillment: (fulfillmentData, dateIssued) => {
        const newFulfillment: Fulfillment = {
          ...fulfillmentData,
          id: generateId('fulfill'),
          items: Array.isArray(fulfillmentData.items) ? fulfillmentData.items.map(item => ({ ...item })) : [], 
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
              items: Array.isArray(f.items) ? f.items.map(item => ({...item })) : [], 
              dateIssued: f.dateIssued ? new Date(f.dateIssued) : new Date(), 
              lastUpdated: f.lastUpdated ? new Date(f.lastUpdated) : new Date()
          })).sort((a,b) => new Date(b.dateIssued).getTime() - new Date(a.dateIssued).getTime()),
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
              return revivedF;
            });
          }
          return value;
        },
      }),
      version: 1,
      migrate: (persistedState: unknown, version: number) => {
        console.log(`Migrating fulfillment-storage from version ${version}`);
        return persistedState as FulfillmentState;
      },
    }
  )
);

