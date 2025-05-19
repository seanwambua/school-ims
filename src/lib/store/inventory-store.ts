
import { create } from 'zustand';
import type { Item, StorageLocation } from '@prisma/client'; // Import Prisma-generated types
import type { ItemFormValues, LocationFormValues } from '@/lib/schemas';
import { getDisplayValue } from '../utils'; // For processing encrypted fields if any were to be displayed directly

// Process functions for API data (assuming API returns data matching Prisma schema)
const processApiItem = (item: any): Item => ({
  ...item,
  name: getDisplayValue(item.name), // Example if name could be encrypted, adjust as needed
  description: item.description ? getDisplayValue(item.description) : null,
  createdAt: item.createdAt ? new Date(item.createdAt) : new Date(),
  updatedAt: item.updatedAt ? new Date(item.updatedAt) : new Date(),
  quantity: Number(item.quantity || 0),
  reorderPoint: Number(item.reorderPoint || 0),
  // Related entities should already be Prisma types or null from the API
  // No need to call processApiCategory, etc., here if API returns populated relations
  // If API returns only IDs, then you'd fetch related data separately or adjust API response
});

const processApiLocation = (location: any): StorageLocation => ({
  ...location,
  name: getDisplayValue(location.name),
  description: location.description ? getDisplayValue(location.description) : null,
  createdAt: location.createdAt ? new Date(location.createdAt) : new Date(),
  updatedAt: location.updatedAt ? new Date(location.updatedAt) : new Date(),
});


export interface BatchItemUpdates extends Partial<Pick<Item, 'categoryId' | 'unitId' | 'locationId' | 'supplierId' | 'reorderPoint'>> {}

interface InventoryState {
  items: Item[];
  locations: StorageLocation[];
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;

  fetchItems: () => Promise<void>;
  fetchLocations: () => Promise<void>;

  addItem: (itemData: ItemFormValues) => Promise<Item | null>; 
  updateItem: (itemId: string, itemData: Partial<Omit<ItemFormValues, 'id'>>) => Promise<boolean>; 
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
  
  setItems: (items: Item[]) => void;
  setLocations: (locations: StorageLocation[]) => void;
}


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
            items: itemsData.map(processApiItem).sort((a: Item, b: Item) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), 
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
            locations: locationsData.map(processApiLocation).sort((a: StorageLocation, b: StorageLocation) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), 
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
            items: [...state.items, processedNewItem].sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))),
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
            ).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))),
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
        set({ isLoading: true, error: null });
        let allSuccessful = true;
        const currentItems = get().items;
        const updatedItemsState = [...currentItems];
        let cumulativeError = "";

        for (const itemId of itemIds) {
            try {
                const response = await fetch(`/api/inventory/items/${itemId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(updates), 
                });
                if (!response.ok) {
                    allSuccessful = false;
                    const errorData = await response.json().catch(() => ({ message: `Failed to update item ${itemId}` }));
                    const errorMessage = `Item ${getDisplayValue(updatedItemsState.find(i => i.id === itemId)?.name || itemId)}: ${errorData.message || response.statusText}`;
                    console.error(errorMessage);
                    cumulativeError = cumulativeError ? `${cumulativeError}; ${errorMessage}` : errorMessage;
                    continue; 
                }
                const updatedItemFromServer = await response.json();
                const processed = processApiItem(updatedItemFromServer);
                const index = updatedItemsState.findIndex(i => i.id === itemId);
                if (index !== -1) {
                    updatedItemsState[index] = processed;
                }
            } catch (error: any) {
                allSuccessful = false;
                const errorMessage = `Item ${getDisplayValue(updatedItemsState.find(i => i.id === itemId)?.name || itemId)} (local error): ${error.message}`;
                console.error(errorMessage, error);
                cumulativeError = cumulativeError ? `${cumulativeError}; ${errorMessage}` : errorMessage;
            }
        }
        set({ items: updatedItemsState.sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), isLoading: false, error: cumulativeError || null, lastUpdated: new Date() });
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
        set({ isLoading: true, error: null });
        let allSuccessful = true;
        let successfullyDeletedIds: string[] = [];
        let cumulativeError = "";

        for (const itemId of itemIds) {
            try {
                const response = await fetch(`/api/inventory/items/${itemId}`, { method: 'DELETE' });
                if (!response.ok) {
                    allSuccessful = false;
                    const errorData = await response.json().catch(() => ({ message: `Failed to delete item ${itemId}` }));
                    const errorMessage = `Item ${getDisplayValue(get().items.find(i => i.id === itemId)?.name || itemId)}: ${errorData.message || response.statusText}`;
                    console.error(errorMessage);
                    cumulativeError = cumulativeError ? `${cumulativeError}; ${errorMessage}` : errorMessage;
                } else {
                    successfullyDeletedIds.push(itemId);
                }
            } catch (error: any) {
                allSuccessful = false;
                const errorMessage = `Item ${getDisplayValue(get().items.find(i => i.id === itemId)?.name || itemId)} (local error): ${error.message}`;
                console.error(errorMessage, error);
                 cumulativeError = cumulativeError ? `${cumulativeError}; ${errorMessage}` : errorMessage;
            }
        }
         if(successfullyDeletedIds.length > 0){
            set(state => ({
                items: state.items.filter(item => !successfullyDeletedIds.includes(item.id)),
            }));
        }
        set({ isLoading: false, error: cumulativeError || null, lastUpdated: new Date() });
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
            locations: [...state.locations, processedNewLocation].sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), 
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
            ).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))),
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
        let cumulativeError = "";

        for (const locationId of locationIds) {
            try {
                const response = await fetch(`/api/inventory/locations/${locationId}`, { method: 'DELETE' });
                if (!response.ok) {
                    allSuccessful = false;
                    const errorData = await response.json().catch(() => ({ message: `Failed to delete location ${locationId}`}));
                    const errorMessage = `Location ${getDisplayValue(get().locations.find(l=>l.id === locationId)?.name || locationId)}: ${errorData.message || response.statusText}`;
                    console.error(errorMessage);
                     cumulativeError = cumulativeError ? `${cumulativeError}; ${errorMessage}` : errorMessage;
                } else {
                     successfullyDeletedIds.push(locationId);
                }
            } catch (error: any) {
                allSuccessful = false;
                const errorMessage = `Location ${getDisplayValue(get().locations.find(l=>l.id === locationId)?.name || locationId)} (local error): ${error.message}`;
                console.error(errorMessage, error);
                 cumulativeError = cumulativeError ? `${cumulativeError}; ${errorMessage}` : errorMessage;
            }
        }
         if(successfullyDeletedIds.length > 0){
            set(state => ({
                locations: state.locations.filter(loc => !successfullyDeletedIds.includes(loc.id)),
            }));
        }
        set({ isLoading: false, error: cumulativeError || null, lastUpdated: new Date() });
        return allSuccessful;
      },

      getItemById: (itemId: string) => get().items.find(item => item.id === itemId),
      getLocationById: (locationId: string) => get().locations.find(loc => loc.id === locationId),
      getLowStockItems: () => get().items.filter(item => item.quantity <= (item.reorderPoint || 0)),
      
      setItems: (items) => set({ items: items.map(processApiItem).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), error: null, isLoading: false, lastUpdated: new Date() }),
      setLocations: (locations) => set({ locations: locations.map(processApiLocation).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), error: null, isLoading: false, lastUpdated: new Date() }),
    })
);

if (typeof window !== 'undefined') {
  useInventoryStore.getState().fetchItems();
  useInventoryStore.getState().fetchLocations();
}
