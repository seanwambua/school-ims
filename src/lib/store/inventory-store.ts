
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Item, StorageLocation } from '@/lib/types';

// Mock data from inventory/page.tsx
const initialMockItems: Item[] = [];
// Array.from({ length: 105 }, (_, i) => ({
//   id: `item-${String(i + 1).padStart(3, '0')}`,
//   name: `Item Name ${i + 1}`,
//   category: i % 3 === 0 ? "Stationery" : i % 3 === 1 ? "Cleaning Supplies" : "IT Equipment",
//   quantity: Math.floor(Math.random() * 200) + 1,
//   unit: "pieces",
//   reorderPoint: 50,
//   location: `Shelf ${String.fromCharCode(65 + (i % 5))}${Math.ceil((i + 1) / 5)}`,
//   lastUpdated: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
//   supplier: `Supplier ${String.fromCharCode(65 + (i % 4))}`,
// }));

const initialMockStorageLocations: StorageLocation[] = [];
// [
//     { id: "loc-001", name: "Main Store - Shelf A1", description: "Top shelf for exercise books" },
//     { id: "loc-002", name: "Main Store - Shelf A2", description: "Pens and pencils" },
//     { id: "loc-003", name: "Staff Room Cabinet", description: "Markers and teaching aids" },
//     { id: "loc-004", name: "Cleaning Closet", description: "Ground floor, near washrooms" },
//     { id: "loc-005", name: "IT Office", description: "Spare parts and consumables" },
//     { id: "loc-006", name: "Admin Office Desk", description: "Common office supplies" },
// ];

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
