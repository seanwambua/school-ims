
import { create } from 'zustand';
// Removed persist and createJSONStorage as we are moving away from localStorage for inventory
// import { persist, createJSONStorage } from 'zustand/middleware';
import type { Item, StorageLocation } from '@/lib/types';
// generateId might still be useful for client-side optimistic updates if implemented
import { generateId, getDisplayValue, prepareOptionalValueForStorage, prepareValueForStorage } from '@/lib/utils';
import type { ItemFormValues, LocationFormValues } from '@/lib/schemas';
// import { encryptedLocalStorage } from '@/lib/encryptedStateStorage'; // No longer using for this store

export interface BatchItemUpdates extends Partial<Pick<Item, 'category' | 'unit' | 'location' | 'supplier' | 'reorderPoint'>> {}

interface InventoryState {
  items: Item[];
  locations: StorageLocation[];
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null; // Can be null if no data fetched yet

  fetchItems: () => Promise<void>;
  fetchLocations: () => Promise<void>; // Added to fetch locations

  addItem: (itemData: ItemFormValues) => Promise<Item | null>; 
  updateItem: (itemId: string, itemData: Partial<Omit<ItemFormValues, 'id' | 'lastUpdated'>>) => Promise<boolean>; 
  batchUpdateItems: (itemIds: string[], updates: BatchItemUpdates) => Promise<boolean>; 
  deleteItem: (itemId: string) => Promise<boolean>; 
  deleteMultipleItems: (itemIds: string[]) => Promise<boolean>; 
  
  addLocation: (locationData: LocationFormValues) => Promise<StorageLocation | null>;
  updateLocation: (locationId: string, locationData: Partial<Omit<LocationFormValues, 'id'>>) => Promise<boolean>;
  deleteLocation: (locationId: string) => Promise<boolean>;
  deleteMultipleLocations: (locationIds: string[]) => Promise<boolean>;

  getItemById: (itemId: string) => Item | undefined;
  getLocationById: (locationId: string) => StorageLocation | undefined;
  getLowStockItems: () => Item[];
  
  // setItems and setLocations might still be useful for initial hydration or testing
  setItems: (items: Item[]) => void;
  setLocations: (locations: StorageLocation[]) => void;
}

// Helper to process dates from API
const processApiItem = (item: any): Item => ({
  ...item,
  lastUpdated: item.lastUpdated ? new Date(item.lastUpdated) : new Date(),
  // Ensure numeric fields are numbers
  quantity: Number(item.quantity || 0),
  reorderPoint: Number(item.reorderPoint || 0),
});

const processApiLocation = (location: any): StorageLocation => ({
  ...location,
  lastUpdated: location.lastUpdated ? new Date(location.lastUpdated) : new Date(),
});


export const useInventoryStore = create<InventoryState>(
    (set, get) => ({
      items: [],
      locations: [], 
      isLoading: false,
      error: null,
      lastUpdated: null,

      fetchItems: async () => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch('/api/inventory/items');
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Failed to fetch items' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
          }
          const itemsData = await response.json();
          set({ 
            items: itemsData.map(processApiItem).sort((a: Item, b: Item) => a.name.localeCompare(b.name)), 
            isLoading: false, 
            lastUpdated: new Date() 
          });
        } catch (error: any) {
          console.error("Failed to fetch items:", error);
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
        }
      },

      fetchLocations: async () => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch('/api/inventory/locations');
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Failed to fetch locations' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
          }
          const locationsData = await response.json();
          set({ 
            locations: locationsData.map(processApiLocation).sort((a: StorageLocation, b: StorageLocation) => a.name.localeCompare(b.name)), 
            isLoading: false, 
            lastUpdated: new Date() 
          });
        } catch (error: any) {
          console.error("Failed to fetch locations:", error);
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
        }
      },

      addItem: async (itemData) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch('/api/inventory/items', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(itemData),
          });
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Failed to add item' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
          }
          const newItem = await response.json();
          const processedNewItem = processApiItem(newItem);
          set((state) => ({
            items: [...state.items, processedNewItem].sort((a,b) => a.name.localeCompare(b.name)),
            isLoading: false,
            lastUpdated: new Date()
          }));
          return processedNewItem;
        } catch (error: any) {
          console.error("Failed to add item:", error);
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
          return null;
        }
      },

      updateItem: async (itemId, itemData) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch(`/api/inventory/items/${itemId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(itemData),
          });
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Failed to update item' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
          }
          const updatedItem = await response.json();
          const processedUpdatedItem = processApiItem(updatedItem);
          set(state => ({
            items: state.items.map(item => 
              item.id === itemId ? processedUpdatedItem : item
            ).sort((a,b) => a.name.localeCompare(b.name)),
            isLoading: false,
            lastUpdated: new Date()
          }));
          return true;
        } catch (error: any) {
          console.error("Failed to update item:", error);
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
          return false;
        }
      },

      batchUpdateItems: async (itemIds, updates) => {
        // This would ideally be a single API call, but for now, we'll do multiple.
        // A backend endpoint /api/inventory/items/batch-update would be better.
        set({ isLoading: true, error: null });
        let allSuccessful = true;
        const currentItems = get().items;
        const updatedItemsState = [...currentItems];

        for (const itemId of itemIds) {
            try {
                const response = await fetch(`/api/inventory/items/${itemId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(updates),
                });
                if (!response.ok) {
                    allSuccessful = false;
                    const errorData = await response.json().catch(() => ({}));
                    console.error(`Failed to batch update item ${itemId}: ${errorData.message || response.statusText}`);
                    // Potentially collect individual errors
                    set(state => ({ error: (state.error ? state.error + '; ' : '') + `Item ${itemId} update failed: ${errorData.message || response.statusText}` }));
                    continue; // Continue with next item
                }
                const updatedItemFromServer = await response.json();
                const processed = processApiItem(updatedItemFromServer);
                const index = updatedItemsState.findIndex(i => i.id === itemId);
                if (index !== -1) {
                    updatedItemsState[index] = processed;
                }
            } catch (error: any) {
                allSuccessful = false;
                console.error(`Error during batch update for item ${itemId}:`, error);
                set(state => ({ error: (state.error ? state.error + '; ' : '') + `Item ${itemId} update error: ${error.message}` }));
            }
        }
        set({ items: updatedItemsState.sort((a,b) => a.name.localeCompare(b.name)), isLoading: false, lastUpdated: new Date() });
        return allSuccessful;
      },

      deleteItem: async (itemId) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch(`/api/inventory/items/${itemId}`, { method: 'DELETE' });
          if (!response.ok) {
             const errorData = await response.json().catch(() => ({ message: 'Failed to delete item' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
          }
          set(state => ({
            items: state.items.filter(item => item.id !== itemId),
            isLoading: false,
            lastUpdated: new Date()
          }));
          return true;
        } catch (error: any) {
          console.error("Failed to delete item:", error);
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
          return false;
        }
      },

      deleteMultipleItems: async (itemIds) => {
        // Similar to batchUpdate, ideally one API call: /api/inventory/items/batch-delete
        set({ isLoading: true, error: null });
        let allSuccessful = true;
        let successfullyDeletedIds: string[] = [];

        for (const itemId of itemIds) {
            try {
                const response = await fetch(`/api/inventory/items/${itemId}`, { method: 'DELETE' });
                if (!response.ok) {
                    allSuccessful = false;
                    const errorData = await response.json().catch(() => ({}));
                    console.error(`Failed to batch delete item ${itemId}: ${errorData.message || response.statusText}`);
                     set(state => ({ error: (state.error ? state.error + '; ' : '') + `Item ${itemId} delete failed: ${errorData.message || response.statusText}` }));
                } else {
                    successfullyDeletedIds.push(itemId);
                }
            } catch (error: any) {
                allSuccessful = false;
                console.error(`Error during batch delete for item ${itemId}:`, error);
                set(state => ({ error: (state.error ? state.error + '; ' : '') + `Item ${itemId} delete error: ${error.message}` }));
            }
        }
        if(successfullyDeletedIds.length > 0){
            set(state => ({
                items: state.items.filter(item => !successfullyDeletedIds.includes(item.id)),
            }));
        }
        set({ isLoading: false, lastUpdated: new Date() });
        return allSuccessful;
      },
      
      addLocation: async (locationData) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch('/api/inventory/locations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(locationData),
          });
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Failed to add location' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
          }
          const newLocation = await response.json();
          const processedNewLocation = processApiLocation(newLocation);
          set((state) => ({ 
            locations: [...state.locations, processedNewLocation].sort((a,b) => a.name.localeCompare(b.name)), 
            isLoading: false, 
            lastUpdated: new Date() 
          }));
          return processedNewLocation;
        } catch (error: any) {
          console.error("Failed to add location:", error);
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
          return null;
        }
      },

      updateLocation: async (locationId, locationData) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch(`/api/inventory/locations/${locationId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(locationData),
          });
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Failed to update location' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
          }
          const updatedLocation = await response.json();
          const processedUpdatedLocation = processApiLocation(updatedLocation);
          set((state) => ({
            locations: state.locations.map((loc) =>
              loc.id === locationId ? processedUpdatedLocation : loc
            ).sort((a,b) => a.name.localeCompare(b.name)),
            isLoading: false,
            lastUpdated: new Date()
          }));
          return true;
        } catch (error: any) {
          console.error("Failed to update location:", error);
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
          return false;
        }
      },

      deleteLocation: async (locationId) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch(`/api/inventory/locations/${locationId}`, { method: 'DELETE' });
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Failed to delete location' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
          }
          set((state) => ({
            locations: state.locations.filter((loc) => loc.id !== locationId),
            isLoading: false,
            lastUpdated: new Date()
          }));
          return true;
        } catch (error: any) {
          console.error("Failed to delete location:", error);
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
          return false;
        }
      },

      deleteMultipleLocations: async (locationIds) => {
         set({ isLoading: true, error: null });
        let allSuccessful = true;
        let successfullyDeletedIds: string[] = [];

        for (const locationId of locationIds) {
            try {
                const response = await fetch(`/api/inventory/locations/${locationId}`, { method: 'DELETE' });
                if (!response.ok) {
                    allSuccessful = false;
                    const errorData = await response.json().catch(() => ({}));
                    console.error(`Failed to batch delete location ${locationId}: ${errorData.message || response.statusText}`);
                    set(state => ({ error: (state.error ? state.error + '; ' : '') + `Location ${locationId} delete failed: ${errorData.message || response.statusText}` }));
                } else {
                     successfullyDeletedIds.push(locationId);
                }
            } catch (error: any) {
                allSuccessful = false;
                console.error(`Error during batch delete for location ${locationId}:`, error);
                 set(state => ({ error: (state.error ? state.error + '; ' : '') + `Location ${locationId} delete error: ${error.message}` }));
            }
        }
         if(successfullyDeletedIds.length > 0){
            set(state => ({
                locations: state.locations.filter(loc => !successfullyDeletedIds.includes(loc.id)),
            }));
        }
        set({ isLoading: false, lastUpdated: new Date() });
        return allSuccessful;
      },

      getItemById: (itemId: string) => get().items.find(item => item.id === itemId),
      getLocationById: (locationId: string) => get().locations.find(loc => loc.id === locationId),
      getLowStockItems: () => get().items.filter(item => item.quantity <= (item.reorderPoint || 0)),
      
      // These are now mostly for setting initial state from API or for tests
      setItems: (items) => set({ items: items.map(processApiItem).sort((a,b) => a.name.localeCompare(b.name)), error: null, isLoading: false, lastUpdated: new Date() }),
      setLocations: (locations) => set({ locations: locations.map(processApiLocation).sort((a,b) => a.name.localeCompare(b.name)), error: null, isLoading: false, lastUpdated: new Date() }),
    })
    // Removed persist wrapper
);

// Initial data fetch when the store is created (client-side)
if (typeof window !== 'undefined') {
  useInventoryStore.getState().fetchItems();
  useInventoryStore.getState().fetchLocations();
}
