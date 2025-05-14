
import { create } from 'zustand';
// Persist is removed for now to simplify initial MongoDB integration.
// It can be added back later with careful consideration of sync logic.
// import { persist, createJSONStorage } from 'zustand/middleware';
import type { Item, StorageLocation } from '@/lib/types';
import { generateId } from '@/lib/utils'; // Still useful for client-side optimistic updates if needed
import type { ItemFormValues, LocationFormValues } from '@/lib/schemas';

export interface BatchItemUpdates extends Partial<Pick<Item, 'category' | 'unit' | 'location' | 'supplier' | 'reorderPoint'>> {}

interface InventoryState {
  items: Item[];
  locations: StorageLocation[]; // Locations will also move to DB eventually
  isLoading: boolean;
  error: string | null;

  fetchItems: () => Promise<void>;
  addItem: (itemData: ItemFormValues) => Promise<Item | null>; // Returns new item or null on failure
  updateItem: (itemId: string, itemData: Partial<Omit<ItemFormValues, 'id' | 'lastUpdated' | 'userId'>>) => Promise<boolean>; // Exclude userId as it's creator only
  batchUpdateItems: (itemIds: string[], updates: BatchItemUpdates) => Promise<boolean>;
  deleteItem: (itemId: string) => Promise<boolean>;
  deleteMultipleItems: (itemIds: string[]) => Promise<boolean>;
  
  // Location methods - will need similar API integration
  addLocation: (locationData: LocationFormValues) => StorageLocation | null; // Keeping sync for now
  updateLocation: (locationId: string, locationData: Partial<Omit<LocationFormValues, 'id'>>) => void;
  deleteLocation: (locationId: string) => void;
  deleteMultipleLocations: (locationIds: string[]) => void;

  getItemById: (itemId: string) => Item | undefined;
  getLocationById: (locationId: string) => StorageLocation | undefined;
  getLowStockItems: () => Item[];
  
  setItems: (items: Item[]) => void; // Keep for direct setting if needed (e.g. after full sync)
  setLocations: (locations: StorageLocation[]) => void;
}

export const useInventoryStore = create<InventoryState>((set, get) => ({
  items: [],
  locations: [], 
  isLoading: false,
  error: null,

  fetchItems: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/items');
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Failed to parse error from item API' }));
        throw new Error(errorData.error || `API Error fetching items: ${response.status}`);
      }
      const fetchedItems: Item[] = await response.json();
      const processedItems = fetchedItems.map(item => ({
        ...item,
        lastUpdated: new Date(item.lastUpdated), 
      }));
      set({ items: processedItems.sort((a, b) => a.name.localeCompare(b.name)), isLoading: false });
    } catch (err: any) {
      console.error("Failed to fetch items from API", err);
      set({ error: err.message || 'Failed to fetch items', isLoading: false, items: [] });
    }
  },

  addItem: async (itemData) => {
    set({ isLoading: true });
    try {
      const response = await fetch('/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(itemData),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({error: 'Failed to parse error from item API'}));
        throw new Error(errorData.error || `API Error adding item: ${response.status}`);
      }
      const newItem: Item = await response.json();
      const processedNewItem = { ...newItem, lastUpdated: new Date(newItem.lastUpdated) };
      
      set((state) => ({
        items: [processedNewItem, ...state.items].sort((a,b) => a.name.localeCompare(b.name)),
        isLoading: false,
        error: null,
      }));
      return processedNewItem;
    } catch (err: any) {
      console.error("Failed to add item via API", err);
      set({ error: err.message || 'Failed to add item', isLoading: false });
      return null;
    }
  },

  updateItem: async (itemId, itemData) => {
    set({ isLoading: true });
    try {
        const response = await fetch(`/api/items/${itemId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json'},
            body: JSON.stringify(itemData),
        });
        if(!response.ok) {
            const errorData = await response.json().catch(() => ({error: 'Failed to parse error from item API'}));
            throw new Error(errorData.error || `API Error updating item: ${response.status}`);
        }
        const updatedItem: Item = await response.json();
        const processedUpdatedItem = { ...updatedItem, lastUpdated: new Date(updatedItem.lastUpdated) };

        set(state => ({
            items: state.items.map(item => item.id === itemId ? processedUpdatedItem : item)
                              .sort((a,b) => a.name.localeCompare(b.name)),
            isLoading: false,
            error: null,
        }));
        return true;
    } catch (err: any) {
        console.error(`Failed to update item ${itemId} via API`, err);
        set({ error: err.message || `Failed to update item ${itemId}`, isLoading: false});
        return false;
    }
  },

  batchUpdateItems: async (itemIds, updates) => {
    // This should ideally be a single API call to a batch update endpoint
    // For now, we'll simulate by calling updateItem for each
    set({ isLoading: true });
    let allSuccessful = true;
    const currentItems = get().items;
    const updatedItems = [...currentItems];

    for (const itemId of itemIds) {
        const response = await fetch(`/api/items/${itemId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json'},
            body: JSON.stringify(updates),
        });
        if (!response.ok) {
            allSuccessful = false;
            const errorData = await response.json().catch(() => ({error: 'Failed to parse error'}));
            console.error(`Failed to batch update item ${itemId}: ${errorData.error || response.status}`);
            // Potentially collect errors to show to user
        } else {
            const updatedItemFromServer: Item = await response.json();
            const index = updatedItems.findIndex(i => i.id === itemId);
            if (index !== -1) {
                updatedItems[index] = { ...updatedItemFromServer, lastUpdated: new Date(updatedItemFromServer.lastUpdated) };
            }
        }
    }
    set({ items: updatedItems.sort((a,b) => a.name.localeCompare(b.name)), isLoading: false, error: allSuccessful ? null : "Some items failed to update during batch operation." });
    return allSuccessful;
  },

  deleteItem: async (itemId) => {
    set({isLoading: true });
    try {
        const response = await fetch(`/api/items/${itemId}`, { method: 'DELETE' });
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({error: 'Failed to parse error'}));
            throw new Error(errorData.error || `API Error deleting item: ${response.status}`);
        }
        set(state => ({
            items: state.items.filter(item => item.id !== itemId),
            isLoading: false,
            error: null,
        }));
        return true;
    } catch (err: any) {
        console.error(`Failed to delete item ${itemId} via API`, err);
        set({ error: err.message || `Failed to delete item ${itemId}`, isLoading: false });
        return false;
    }
  },

  deleteMultipleItems: async (itemIds) => {
    set({ isLoading: true });
    let allSuccessful = true;
    let remainingItems = [...get().items];

    for (const itemId of itemIds) {
        const response = await fetch(`/api/items/${itemId}`, { method: 'DELETE'});
        if (!response.ok) {
            allSuccessful = false;
            const errorData = await response.json().catch(() => ({error: 'Failed to parse error'}));
            console.error(`Failed to batch delete item ${itemId}: ${errorData.error || response.status}`);
        } else {
            remainingItems = remainingItems.filter(item => item.id !== itemId);
        }
    }
    set({ items: remainingItems, isLoading: false, error: allSuccessful ? null : "Some items failed to delete during batch operation." });
    return allSuccessful;
  },
  
  addLocation: (locationData) => {
    // TODO: Integrate with /api/locations POST
    console.warn("addLocation API not implemented yet. Using local store only.");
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
      // userId: clerkUserId, // Add if locations are user-specific and API supports it
    };
    set((state) => ({ locations: [...state.locations, newLocation].sort((a, b) => a.name.localeCompare(b.name)), error: null }));
    return newLocation;
  },
  updateLocation: (locationId, locationData) => {
    // TODO: Integrate with /api/locations/[id] PUT
    console.warn("updateLocation API not implemented yet. Using local store only.");
    set((state) => ({
      locations: state.locations.map((loc) =>
        loc.id === locationId ? { ...loc, ...locationData, lastUpdated: new Date() } : loc
      ).sort((a, b) => a.name.localeCompare(b.name)),
      error: null
    }));
  },
  deleteLocation: (locationId) => {
    // TODO: Integrate with /api/locations/[id] DELETE
    console.warn("deleteLocation API not implemented yet. Using local store only.");
    set((state) => ({
      locations: state.locations.filter((loc) => loc.id !== locationId),
      error: null
    }));
  },
  deleteMultipleLocations: (locationIds) => {
    // TODO: Integrate with a batch delete API for locations
    console.warn("deleteMultipleLocations API not implemented. Using local store only.");
    set((state) => ({
      locations: state.locations.filter((loc) => !locationIds.includes(loc.id)),
      error: null
    }));
  },

  getItemById: (itemId: string) => get().items.find(item => item.id === itemId),
  getLocationById: (locationId: string) => get().locations.find(loc => loc.id === locationId),
  getLowStockItems: () => get().items.filter(item => item.quantity <= (item.reorderPoint || 0)), // Ensure reorderPoint is handled if undefined
  
  setItems: (items) => set({ items: items.map(i => ({...i, lastUpdated: new Date(i.lastUpdated)})).sort((a,b) => a.name.localeCompare(b.name)), error: null, isLoading: false }),
  setLocations: (locations) => set({ locations: locations.map(l => ({...l, lastUpdated: new Date(l.lastUpdated)})).sort((a,b) => a.name.localeCompare(b.name)), error: null, isLoading: false }),
}));

