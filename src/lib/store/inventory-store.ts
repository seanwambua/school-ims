
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Item, StorageLocation } from '@/lib/types';
import type { ItemFormValues, LocationFormValues } from '@/lib/schemas';
import { generateId, getDisplayValue } from '../utils';
import { encryptedLocalStorage } from '@/lib/encryptedStateStorage';

export interface BatchItemUpdates extends Partial<Pick<Item, 'categoryId' | 'unitId' | 'locationId' | 'supplierId' | 'reorderPoint'>> {}

const initialMockItems: Item[] = [];
const initialMockLocations: StorageLocation[] = [];

const inventoryDateFields = ['lastUpdated', 'createdAt', 'updatedAt'];

interface InventoryState {
  items: Item[];
  locations: StorageLocation[];
  isLoading: boolean; // Kept for potential async local ops or future API integration
  error: string | null;
  lastUpdated: Date | null;

  fetchItems: () => Promise<void>; // Will load from localStorage via persist
  fetchLocations: () => Promise<void>; // Will load from localStorage via persist

  addItem: (itemData: ItemFormValues) => Item | null;
  updateItem: (itemId: string, itemData: Partial<Omit<ItemFormValues, 'id'>>) => boolean;
  batchUpdateItems: (itemIds: string[], updates: BatchItemUpdates) => boolean;
  deleteItem: (itemId: string) => boolean;
  deleteMultipleItems: (itemIds: string[]) => boolean;

  addLocation: (locationData: LocationFormValues) => StorageLocation | null;
  updateLocation: (locationId: string, locationData: Partial<Omit<LocationFormValues, 'id'>>) => boolean;
  deleteLocation: (locationId: string) => boolean;
  deleteMultipleLocations: (locationIds: string[]) => boolean;

  getItemById: (itemId: string) => Item | undefined;
  getLocationById: (locationId: string) => StorageLocation | undefined;
  getLowStockItems: () => Item[];

  setItems: (items: Item[]) => void; // For direct manipulation, e.g., after import
  setLocations: (locations: StorageLocation[]) => void;
}

export const useInventoryStore = create(
  persist<InventoryState>(
    (set, get) => ({
      items: initialMockItems,
      locations: initialMockLocations,
      isLoading: false,
      error: null,
      lastUpdated: null,

      fetchItems: async () => {
        // Data is loaded by persist middleware from localStorage
        set({ isLoading: false, lastUpdated: new Date() });
      },
      fetchLocations: async () => {
        // Data is loaded by persist middleware from localStorage
        set({ isLoading: false, lastUpdated: new Date() });
      },

      addItem: (itemData) => {
        try {
          const newItem: Item = {
            ...itemData,
            id: generateId('item'),
            createdAt: new Date(),
            updatedAt: new Date(),
            userId: 'local-user', // Placeholder
            // Prisma relations are now direct string IDs or null
            categoryId: itemData.categoryId || null,
            unitId: itemData.unitId || null,
            supplierId: itemData.supplierId || null,
            locationId: itemData.locationId || null,
          };
          set((state) => ({
            items: [...state.items, newItem].sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))),
            lastUpdated: new Date(),
            error: null,
          }));
          return newItem;
        } catch (e) {
          console.error("Error adding item locally:", e);
          set({ error: "Failed to add item locally" });
          return null;
        }
      },
      updateItem: (itemId, itemData) => {
         try {
          set((state) => ({
            items: state.items.map((item) =>
              item.id === itemId
                ? { ...item, ...itemData, updatedAt: new Date() }
                : item
            ).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))),
            lastUpdated: new Date(),
            error: null,
          }));
          return true;
        } catch (e) {
          console.error("Error updating item locally:", e);
          set({ error: "Failed to update item locally" });
          return false;
        }
      },
      batchUpdateItems: (itemIds, updates) => {
        try {
            set(state => ({
                items: state.items.map(item =>
                    itemIds.includes(item.id)
                        ? { ...item, ...updates, updatedAt: new Date() }
                        : item
                ).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))),
                lastUpdated: new Date(),
                error: null,
            }));
            return true;
        } catch (e) {
          console.error("Error batch updating items locally:", e);
          set({ error: "Failed to batch update items locally" });
          return false;
        }
      },
      deleteItem: (itemId) => {
        try {
            set((state) => ({
                items: state.items.filter((item) => item.id !== itemId),
                lastUpdated: new Date(),
                error: null,
            }));
            return true;
        } catch (e) {
          console.error("Error deleting item locally:", e);
          set({ error: "Failed to delete item locally" });
          return false;
        }
      },
      deleteMultipleItems: (itemIds) => {
         try {
            set(state => ({
                items: state.items.filter(item => !itemIds.includes(item.id)),
                lastUpdated: new Date(),
                error: null,
            }));
            return true;
        } catch (e) {
          console.error("Error deleting multiple items locally:", e);
          set({ error: "Failed to delete multiple items locally" });
          return false;
        }
      },
      addLocation: (locationData) => {
        try {
            const newLocation: StorageLocation = {
                ...locationData,
                id: generateId('loc'),
                createdAt: new Date(),
                updatedAt: new Date(),
            };
            set((state) => ({
                locations: [...state.locations, newLocation].sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))),
                lastUpdated: new Date(),
                error: null,
            }));
            return newLocation;
        } catch (e) {
          console.error("Error adding location locally:", e);
          set({ error: "Failed to add location locally" });
          return null;
        }
      },
      updateLocation: (locationId, locationData) => {
        try {
            set((state) => ({
                locations: state.locations.map((loc) =>
                    loc.id === locationId
                        ? { ...loc, ...locationData, updatedAt: new Date() }
                        : loc
                ).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))),
                lastUpdated: new Date(),
                error: null,
            }));
            return true;
        } catch (e) {
          console.error("Error updating location locally:", e);
          set({ error: "Failed to update location locally" });
          return false;
        }
      },
      deleteLocation: (locationId) => {
         try {
            set((state) => ({
                locations: state.locations.filter((loc) => loc.id !== locationId),
                lastUpdated: new Date(),
                error: null,
            }));
            return true;
        } catch (e) {
          console.error("Error deleting location locally:", e);
          set({ error: "Failed to delete location locally" });
          return false;
        }
      },
      deleteMultipleLocations: (locationIds) => {
        try {
            set(state => ({
                locations: state.locations.filter(loc => !locationIds.includes(loc.id)),
                lastUpdated: new Date(),
                error: null,
            }));
            return true;
        } catch (e) {
          console.error("Error deleting multiple locations locally:", e);
          set({ error: "Failed to delete multiple locations locally" });
          return false;
        }
      },
      getItemById: (itemId) => get().items.find(item => item.id === itemId),
      getLocationById: (locationId) => get().locations.find(loc => loc.id === locationId),
      getLowStockItems: () => get().items.filter(item => item.quantity <= (item.reorderPoint || 0)),
      setItems: (items) => set({ items: items.sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), error: null, lastUpdated: new Date() }),
      setLocations: (locations) => set({ locations: locations.sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), error: null, lastUpdated: new Date() }),
    }),
    {
      name: 'inventory-storage',
      storage: createJSONStorage(() => encryptedLocalStorage, {
        replacer: (key, value) => {
          if (inventoryDateFields.includes(key) && value instanceof Date) {
            return value.toISOString();
          }
          if (key === 'items' && Array.isArray(value)) {
            return value.map(item => {
              const serializedItem = { ...item };
              inventoryDateFields.forEach(dateKey => {
                 if (item[dateKey] instanceof Date) {
                  serializedItem[dateKey] = item[dateKey].toISOString();
                }
              });
              return serializedItem;
            });
          }
           if (key === 'locations' && Array.isArray(value)) {
            return value.map(loc => {
              const serializedLoc = { ...loc };
              inventoryDateFields.forEach(dateKey => {
                 if (loc[dateKey] instanceof Date) {
                  serializedLoc[dateKey] = loc[dateKey].toISOString();
                }
              });
              return serializedLoc;
            });
          }
          return value;
        },
        reviver: (key, value) => {
          if (inventoryDateFields.includes(key) && typeof value === 'string') {
            const d = new Date(value);
            if (!isNaN(d.getTime())) return d;
            if (value === null || value === undefined) return undefined;
          }
          if (key === 'items' && Array.isArray(value)) {
            return value.map((item: any) => {
              const revivedItem = { ...item };
              inventoryDateFields.forEach(dateKey => {
                 if (item[dateKey] && typeof item[dateKey] === 'string') {
                    const d = new Date(item[dateKey]);
                    if (!isNaN(d.getTime())) revivedItem[dateKey] = d;
                    else if (item[dateKey] === null || item[dateKey] === undefined) revivedItem[dateKey] = undefined;
                    else revivedItem[dateKey] = new Date(0);
                } else if (!item[dateKey] && (dateKey === 'createdAt' || dateKey === 'updatedAt' || dateKey === 'lastUpdated')) {
                     revivedItem[dateKey] = new Date(0); // Default to epoch if critical date is missing
                }
              });
              return revivedItem;
            });
          }
          if (key === 'locations' && Array.isArray(value)) {
            return value.map((loc: any) => {
              const revivedLoc = { ...loc };
              inventoryDateFields.forEach(dateKey => {
                 if (loc[dateKey] && typeof loc[dateKey] === 'string') {
                    const d = new Date(loc[dateKey]);
                    if (!isNaN(d.getTime())) revivedLoc[dateKey] = d;
                     else if (loc[dateKey] === null || loc[dateKey] === undefined) revivedLoc[dateKey] = undefined;
                    else revivedLoc[dateKey] = new Date(0);
                }  else if (!loc[dateKey] && (dateKey === 'createdAt' || dateKey === 'updatedAt' || dateKey === 'lastUpdated')) {
                     revivedLoc[dateKey] = new Date(0);
                }
              });
              return revivedLoc;
            });
          }
          return value;
        },
      }),
      version: 3, // Incremented version due to removal of API persistence
      migrate: (persistedState: unknown, version: number) => {
        console.log(`Migrating inventory-storage from version ${version}`);
        // Add any specific migration logic here if needed in the future
        return persistedState as InventoryState;
      },
    }
  )
);

// Initialize store on client side
if (typeof window !== 'undefined') {
  useInventoryStore.getState().fetchItems();
  useInventoryStore.getState().fetchLocations();
}
