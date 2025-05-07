
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Item, StorageLocation } from '@/lib/types';

// Mock data removed
const initialMockItems: Item[] = [];
const initialMockStorageLocations: StorageLocation[] = [];

interface InventoryState {
  items: Item[];
  locations: StorageLocation[];
  addItem: (itemData: Omit<Item, 'id' | 'lastUpdated'>) => Item;
  updateItem: (updatedItem: Item) => void;
  deleteItem: (itemId: string) => void;
  addLocation: (locationData: Omit<StorageLocation, 'id'>) => StorageLocation;
  updateLocation: (updatedLocation: StorageLocation) => void;
  deleteLocation: (locationId: string) => void;
  getItemById: (itemId: string) => Item | undefined;
  getLocationById: (locationId: string) => StorageLocation | undefined;
}

export const useInventoryStore = create(
  persist<InventoryState>(
    (set, get) => ({
      items: initialMockItems,
      locations: initialMockStorageLocations,

      addItem: (itemData) => {
        const newItem: Item = {
          ...itemData,
          id: `item-${Date.now()}`, // Simple ID generation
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

      addLocation: (locationData) => {
        const newLocation: StorageLocation = {
          ...locationData,
          id: `loc-${Date.now()}`, // Simple ID generation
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

      getItemById: (itemId: string) => {
        const item = get().items.find(item => item.id === itemId);
        if (item) {
          // Ensure lastUpdated is a Date object
          return { ...item, lastUpdated: new Date(item.lastUpdated) };
        }
        return undefined;
      },

      getLocationById: (locationId: string) => {
        return get().locations.find(loc => loc.id === locationId);
      }
    }),
    {
      name: 'inventory-storage',
      storage: createJSONStorage(() => localStorage),
      // Custom serialization/deserialization for Date objects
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
