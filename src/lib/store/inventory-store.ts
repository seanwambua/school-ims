import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Item, StorageLocation } from '@/lib/types';
import { generateId } from '@/lib/utils';
import type { ItemFormValues } from '@/lib/schemas'; // Use ItemFormValues for adding

const initialMockItems: Item[] = [];
const initialMockStorageLocations: StorageLocation[] = []; // Initialize as empty

interface InventoryState {
  items: Item[];
  locations: StorageLocation[];
  addItem: (itemData: ItemFormValues) => Item; // Use ItemFormValues
  updateItem: (updatedItem: Item) => void;
  deleteItem: (itemId: string) => void;
  deleteMultipleItems: (itemIds: string[]) => void; 
  addLocation: (locationData: Omit<StorageLocation, 'id'>) => StorageLocation | null; // Can return null if not added
  updateLocation: (updatedLocation: StorageLocation) => void;
  deleteLocation: (locationId: string) => void;
  deleteMultipleLocations: (locationIds: string[]) => void; 
  getItemById: (itemId: string) => Item | undefined;
  getLocationById: (locationId: string) => StorageLocation | undefined;
  getLowStockItems: () => Item[];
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
          lastUpdated: new Date(),
        };
        set((state) => ({ items: [newItem, ...state.items].sort((a,b) => a.name.localeCompare(b.name)) }));
        return newItem;
      },

      updateItem: (updatedItem) => {
        set((state) => ({
          items: state.items.map((item) =>
            item.id === updatedItem.id ? { ...updatedItem, lastUpdated: new Date() } : item
          ).sort((a,b) => a.name.localeCompare(b.name)),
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
          console.error("Location name cannot be empty."); // Or throw an error
          return null;
        }
        const existingLocation = get().locations.find(
          (loc) => loc.name.toLowerCase() === trimmedName.toLowerCase()
        );
        if (existingLocation) {
          console.error(`Location with name "${trimmedName}" already exists.`); // Or throw
          return null;
        }
        const newLocation: StorageLocation = {
          ...locationData,
          name: trimmedName, // Use trimmed name
          id: generateId('loc'), 
        };
        set((state) => ({ locations: [...state.locations, newLocation].sort((a,b) => a.name.localeCompare(b.name)) }));
        return newLocation;
      },

      updateLocation: (updatedLocation) => {
        set((state) => ({
          locations: state.locations.map((loc) =>
            loc.id === updatedLocation.id ? updatedLocation : loc
          ).sort((a,b) => a.name.localeCompare(b.name)),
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
        const item = get().items.find(item => item.id === itemId);
        if (item) {
          return { ...item, lastUpdated: new Date(item.lastUpdated) };
        }
        return undefined;
      },

      getLocationById: (locationId: string) => {
        return get().locations.find(loc => loc.id === locationId);
      },
      getLowStockItems: () => {
        return get().items.filter(item => item.quantity <= item.reorderPoint);
      }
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
          },
        });
      },
      deserialize: (str) => {
        const data = JSON.parse(str);
        return {
          ...data,
          state: {
            ...data.state,
            items: data.state.items.map((item: Item & { lastUpdated: string }) => ({
              ...item,
              lastUpdated: new Date(item.lastUpdated),
            })),
          },
        };
      },
    }
  )
);
