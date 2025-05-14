
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Item, StorageLocation } from '@/lib/types';
import { generateId, mockEncrypt, mockDecrypt } from '@/lib/utils';
import type { ItemFormValues, LocationFormValues } from '@/lib/schemas';

export interface BatchItemUpdates extends Partial<Pick<Item, 'category' | 'unit' | 'location' | 'supplier' | 'reorderPoint'>> {}

interface InventoryState {
  items: Item[];
  locations: StorageLocation[];
  isLoading: boolean;
  error: string | null;

  fetchItems: () => Promise<void>;
  addItem: (itemData: ItemFormValues) => Item; // No longer async, as it's local
  updateItem: (itemId: string, itemData: Partial<Omit<ItemFormValues, 'id' | 'lastUpdated'>>) => boolean; // No longer async
  batchUpdateItems: (itemIds: string[], updates: BatchItemUpdates) => boolean; // No longer async
  deleteItem: (itemId: string) => boolean; // No longer async
  deleteMultipleItems: (itemIds: string[]) => boolean; // No longer async
  
  addLocation: (locationData: LocationFormValues) => StorageLocation | null;
  updateLocation: (locationId: string, locationData: Partial<Omit<LocationFormValues, 'id'>>) => void;
  deleteLocation: (locationId: string) => void;
  deleteMultipleLocations: (locationIds: string[]) => void;

  getItemById: (itemId: string) => Item | undefined;
  getLocationById: (locationId: string) => StorageLocation | undefined;
  getLowStockItems: () => Item[];
  
  setItems: (items: Item[]) => void;
  setLocations: (locations: StorageLocation[]) => void;
}

const initialMockItems: Item[] = [];
const initialMockLocations: StorageLocation[] = [];

export const useInventoryStore = create(
  persist<InventoryState>(
    (set, get) => ({
      items: initialMockItems,
      locations: initialMockLocations, 
      isLoading: false,
      error: null,

      fetchItems: async () => {
        set({ isLoading: true, error: null });
        // Simulate API call delay (optional)
        // await new Promise(resolve => setTimeout(resolve, 500)); 
        // Since MongoDB is removed, we don't fetch from an API here.
        // If there was initial data to load from somewhere else (e.g., a JSON file), it would go here.
        // For now, it just ensures isLoading is set correctly and items might be empty or from persisted state.
        set({ isLoading: false, items: get().items.sort((a, b) => a.name.localeCompare(b.name)) }); 
      },

      addItem: (itemData) => {
        // set({ isLoading: true }); // isLoading might not be relevant for purely local ops
        const newItem: Item = {
          ...itemData,
          id: generateId('item'),
          lastUpdated: new Date(),
        };
        set((state) => ({
          items: [newItem, ...state.items].sort((a,b) => a.name.localeCompare(b.name)),
          // isLoading: false,
          error: null,
        }));
        return newItem;
      },

      updateItem: (itemId, itemData) => {
        // set({ isLoading: true });
        let success = false;
        set(state => {
          const itemExists = state.items.some(item => item.id === itemId);
          if (!itemExists) {
            console.error(`Item with ID ${itemId} not found for update.`);
            return { /* isLoading: false, */ error: `Item with ID ${itemId} not found.` };
          }
          const updatedItems = state.items.map(item => 
            item.id === itemId ? { ...item, ...itemData, lastUpdated: new Date() } : item
          ).sort((a,b) => a.name.localeCompare(b.name));
          success = true;
          return { items: updatedItems, /* isLoading: false, */ error: null };
        });
        return success;
      },

      batchUpdateItems: (itemIds, updates) => {
        // set({ isLoading: true });
        set(state => {
          const updatedItems = state.items.map(item => {
            if (itemIds.includes(item.id)) {
              return { ...item, ...updates, lastUpdated: new Date() };
            }
            return item;
          }).sort((a,b) => a.name.localeCompare(b.name));
          return { items: updatedItems, /* isLoading: false, */ error: null };
        });
        return true; // Assumed successful for local-only operation
      },

      deleteItem: (itemId) => {
        // set({isLoading: true });
        let success = false;
        set(state => {
          const initialLength = state.items.length;
          const updatedItems = state.items.filter(item => item.id !== itemId);
          success = updatedItems.length < initialLength;
          if (!success) console.warn(`Item with ID ${itemId} not found for deletion.`);
          return { items: updatedItems, /*isLoading: false, */ error: success ? null : `Item with ID ${itemId} not found.` };
        });
        return success;
      },

      deleteMultipleItems: (itemIds) => {
        // set({ isLoading: true });
        set(state => ({
          items: state.items.filter(item => !itemIds.includes(item.id)),
          // isLoading: false,
          error: null,
        }));
        return true; // Assumed successful for local-only operation
      },
      
      addLocation: (locationData) => {
        const trimmedName = locationData.name.trim();
        if (!trimmedName) {
          set({error: "Location name cannot be empty."});
          return null;
        }
        const existingLocation = get().locations.find(
          (loc) => loc.name.toLowerCase() === trimmedName.toLowerCase()
        );
        if (existingLocation) {
          set({error: `Location with name "${trimmedName}" already exists.`});
          return null;
        }
        const newLocation: StorageLocation = {
          ...locationData,
          name: trimmedName,
          id: generateId('loc'),
          lastUpdated: new Date(),
        };
        set((state) => ({ locations: [...state.locations, newLocation].sort((a, b) => a.name.localeCompare(b.name)), error: null }));
        return newLocation;
      },
      updateLocation: (locationId, locationData) => {
        set((state) => ({
          locations: state.locations.map((loc) =>
            loc.id === locationId ? { ...loc, ...locationData, lastUpdated: new Date() } : loc
          ).sort((a, b) => a.name.localeCompare(b.name)),
          error: null
        }));
      },
      deleteLocation: (locationId) => {
        set((state) => ({
          locations: state.locations.filter((loc) => loc.id !== locationId),
          error: null
        }));
      },
      deleteMultipleLocations: (locationIds) => {
        set((state) => ({
          locations: state.locations.filter((loc) => !locationIds.includes(loc.id)),
          error: null
        }));
      },

      getItemById: (itemId: string) => get().items.find(item => item.id === itemId),
      getLocationById: (locationId: string) => get().locations.find(loc => loc.id === locationId),
      getLowStockItems: () => get().items.filter(item => item.quantity <= (item.reorderPoint || 0)),
      
      setItems: (items) => set({ items: items.map(i => ({...i, lastUpdated: new Date(i.lastUpdated)})).sort((a,b) => a.name.localeCompare(b.name)), error: null, isLoading: false }),
      setLocations: (locations) => set({ locations: locations.map(l => ({...l, lastUpdated: new Date(l.lastUpdated)})).sort((a,b) => a.name.localeCompare(b.name)), error: null, isLoading: false }),
    }),
    {
      name: 'inventory-storage',
      storage: createJSONStorage(() => localStorage),
      serialize: (data) => {
        const stringifiedData = JSON.stringify({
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
        return mockEncrypt(stringifiedData);
      },
      deserialize: (encryptedStr) => {
        let strToParse = encryptedStr;
        try {
          strToParse = mockDecrypt(encryptedStr);
        } catch (e) {
          console.warn("Decryption failed for inventory-storage, attempting to parse as unencrypted:", e);
        }
        const data = JSON.parse(strToParse);
        const state = data.state || {};
        return {
          ...data,
          state: {
            ...state,
            items: Array.isArray(state.items) ? state.items.map((item: Item & { lastUpdated: string | Date }) => ({
              ...item,
              lastUpdated: new Date(item.lastUpdated),
            })) : initialMockItems,
            locations: Array.isArray(state.locations) ? state.locations.map((loc: StorageLocation & { lastUpdated: string | Date }) => ({
              ...loc,
              lastUpdated: new Date(loc.lastUpdated),
            })) : initialMockLocations,
          },
        };
      },
    }
  )
);
