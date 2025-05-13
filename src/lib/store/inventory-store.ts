
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Item, StorageLocation } from '@/lib/types';
import { generateId } from '@/lib/utils';
import type { ItemFormValues, LocationFormValues } from '@/lib/schemas';

const initialMockItems: Item[] = [];
const initialMockStorageLocations: StorageLocation[] = [];

export interface BatchItemUpdates extends Partial<Pick<Item, 'category' | 'unit' | 'location' | 'supplier' | 'reorderPoint'>> {}

interface InventoryState {
  items: Item[];
  locations: StorageLocation[];
  addItem: (itemData: ItemFormValues) => Item;
  updateItem: (itemId: string, itemData: Partial<Omit<ItemFormValues, 'id' | 'lastUpdated'>>) => void;
  batchUpdateItems: (itemIds: string[], updates: BatchItemUpdates) => void;
  deleteItem: (itemId: string) => void;
  deleteMultipleItems: (itemIds: string[]) => void;
  addLocation: (locationData: LocationFormValues) => StorageLocation | null;
  updateLocation: (locationId: string, locationData: Partial<Omit<LocationFormValues, 'id'>>) => void; // Allow partial updates
  deleteLocation: (locationId: string) => void;
  deleteMultipleLocations: (locationIds: string[]) => void;
  getItemById: (itemId: string) => Item | undefined;
  getLocationById: (locationId: string) => StorageLocation | undefined;
  getLowStockItems: () => Item[];
  // For sync
  setItems: (items: Item[]) => void;
  setLocations: (locations: StorageLocation[]) => void;
}

export const useInventoryStore = create(
  persist<InventoryState>(
    (set, get) => ({
      items: initialMockItems,
      locations: initialMockStorageLocations,

      addItem: (itemData) => {
        const newItem: Item = {
          ...itemData,
          id: generateId('item'),
          lastUpdated: new Date(), // Set lastUpdated on creation
        };
        set((state) => ({ items: [newItem, ...state.items].sort((a, b) => a.name.localeCompare(b.name)) }));
        return newItem;
      },

      updateItem: (itemId, itemData) => {
        set((state) => ({
          items: state.items.map((item) =>
            item.id === itemId ? { ...item, ...itemData, lastUpdated: new Date() } : item // Update lastUpdated
          ).sort((a, b) => a.name.localeCompare(b.name)),
        }));
      },

      batchUpdateItems: (itemIds, updates) => {
        set((state) => ({
          items: state.items.map((item) => {
            if (itemIds.includes(item.id)) {
              const updatedItem = { ...item, ...updates, lastUpdated: new Date() }; // Update lastUpdated
              return updatedItem;
            }
            return item;
          }).sort((a,b) => a.name.localeCompare(b.name)),
        }));
      },

      deleteItem: (itemId) => {
        set((state) => ({
          items: state.items.filter((item) => item.id !== itemId),
        }));
      },

      deleteMultipleItems: (itemIds) => {
        set((state) => ({
          items: state.items.filter((item) => !itemIds.includes(item.id)),
        }));
      },

      addLocation: (locationData) => {
        const trimmedName = locationData.name.trim();
        if (!trimmedName) {
          console.error("Location name cannot be empty.");
          return null;
        }
        const existingLocation = get().locations.find(
          (loc) => loc.name.toLowerCase() === trimmedName.toLowerCase()
        );
        if (existingLocation) {
          console.error(`Location with name "${trimmedName}" already exists.`);
          return null;
        }
        const newLocation: StorageLocation = {
          ...locationData,
          name: trimmedName,
          id: generateId('loc'),
          lastUpdated: new Date(), // Set lastUpdated on creation
        };
        set((state) => ({ locations: [...state.locations, newLocation].sort((a, b) => a.name.localeCompare(b.name)) }));
        return newLocation;
      },

      updateLocation: (locationId, locationData) => {
        set((state) => ({
          locations: state.locations.map((loc) =>
            loc.id === locationId ? { ...loc, ...locationData, lastUpdated: new Date() } : loc // Update lastUpdated
          ).sort((a, b) => a.name.localeCompare(b.name)),
        }));
      },

      deleteLocation: (locationId) => {
        set((state) => ({
          locations: state.locations.filter((loc) => loc.id !== locationId),
        }));
      },

      deleteMultipleLocations: (locationIds) => {
        set((state) => ({
          locations: state.locations.filter((loc) => !locationIds.includes(loc.id)),
        }));
      },

      getItemById: (itemId: string) => {
        return get().items.find(item => item.id === itemId);
      },

      getLocationById: (locationId: string) => {
        return get().locations.find(loc => loc.id === locationId);
      },
      getLowStockItems: () => {
        return get().items.filter(item => item.quantity <= item.reorderPoint);
      },
      // For sync
      setItems: (items) => set({ items: items.sort((a,b) => a.name.localeCompare(b.name)) }),
      setLocations: (locations) => set({ locations: locations.sort((a,b) => a.name.localeCompare(b.name)) }),
    }),
    {
      name: 'inventory-storage',
      storage: createJSONStorage(() => localStorage),
      serialize: (data) => {
        return JSON.stringify({
          ...data,
          state: {
            ...data.state,
            items: data.state.items.map(item => ({
              ...item,
              lastUpdated: item.lastUpdated instanceof Date ? item.lastUpdated.toISOString() : item.lastUpdated,
            })),
            locations: data.state.locations.map(loc => ({
              ...loc,
              lastUpdated: loc.lastUpdated instanceof Date ? loc.lastUpdated.toISOString() : loc.lastUpdated,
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
            items: Array.isArray(state.items) ? state.items.map((item: Item & { lastUpdated: string | Date }) => ({ 
              ...item,
              lastUpdated: new Date(item.lastUpdated),
            })) : initialMockItems,
            locations: Array.isArray(state.locations) ? state.locations.filter((loc: StorageLocation) => loc && typeof loc.id === 'string' && loc.id.trim() !== "" && typeof loc.name === 'string' && loc.name.trim() !== "").map((loc: StorageLocation & { lastUpdated: string | Date }) => ({
                ...loc,
                lastUpdated: new Date(loc.lastUpdated)
            })).sort((a: StorageLocation, b: StorageLocation) => a.name.localeCompare(b.name)) : initialMockStorageLocations,
          },
        };
      },
    }
  )
);

