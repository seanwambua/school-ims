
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
  updateItem: (itemId: string, itemData: Partial<Omit<ItemFormValues, 'id' | 'lastUpdated'>>) => Promise<boolean>;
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
  locations: [], // Initialize as empty, to be fetched or managed via API
  isLoading: false,
  error: null,

  fetchItems: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/items');
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `API Error: ${response.status}`);
      }
      const fetchedItems: Item[] = await response.json();
      const processedItems = fetchedItems.map(item => ({
        ...item,
        lastUpdated: new Date(item.lastUpdated), // Ensure date objects
      }));
      set({ items: processedItems.sort((a, b) => a.name.localeCompare(b.name)), isLoading: false });
    } catch (err: any) {
      console.error("Failed to fetch items from API", err);
      set({ error: err.message || 'Failed to fetch items', isLoading: false, items: [] });
    }
  },

  addItem: async (itemData) => {
    // Optimistic update (optional, can be added later)
    // const tempId = generateId('item-temp');
    // const optimisticItem: Item = { ...itemData, id: tempId, lastUpdated: new Date() };
    // set((state) => ({ items: [optimisticItem, ...state.items].sort((a,b) => a.name.localeCompare(b.name)) }));

    try {
      const response = await fetch('/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(itemData),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `API Error: ${response.status}`);
      }
      const newItem: Item = await response.json();
      const processedNewItem = { ...newItem, lastUpdated: new Date(newItem.lastUpdated) };
      
      // Replace optimistic update or add if not using optimistic
      set((state) => ({
        items: [processedNewItem, ...state.items.filter(i => i.id !== /*tempId if optimistic*/ '')].sort((a,b) => a.name.localeCompare(b.name)),
      }));
      return processedNewItem;
    } catch (err: any) {
      console.error("Failed to add item via API", err);
      // Revert optimistic update if used
      // set((state) => ({ items: state.items.filter(i => i.id !== tempId) }));
      set({ error: err.message || 'Failed to add item' });
      return null;
    }
  },

  updateItem: async (itemId, itemData) => {
    // Implement API call for PUT /api/items/{itemId}
    // For now, placeholder:
    console.warn("updateItem via API not fully implemented yet. Updating local state only.");
    set((state) => ({
      items: state.items.map((item) =>
        item.id === itemId ? { ...item, ...itemData, lastUpdated: new Date() } : item
      ).sort((a,b) => a.name.localeCompare(b.name)),
    }));
    return true; // Placeholder
  },

  batchUpdateItems: async (itemIds, updates) => {
    // Implement API call for batch update
    console.warn("batchUpdateItems via API not fully implemented yet. Updating local state only.");
    set((state) => ({
      items: state.items.map((item) => {
        if (itemIds.includes(item.id)) {
          return { ...item, ...updates, lastUpdated: new Date() };
        }
        return item;
      }).sort((a,b) => a.name.localeCompare(b.name)),
    }));
    return true; // Placeholder
  },

  deleteItem: async (itemId) => {
    // Implement API call for DELETE /api/items/{itemId}
    console.warn(`deleteItem via API not fully implemented yet for ID: ${itemId}. Deleting from local state only.`);
    set((state) => ({
      items: state.items.filter((item) => item.id !== itemId),
    }));
    return true; // Placeholder
  },

  deleteMultipleItems: async (itemIds) => {
    // Implement API call for batch delete
    console.warn(`deleteMultipleItems via API not fully implemented for IDs: ${itemIds.join(', ')}. Deleting from local state only.`);
    set((state) => ({
      items: state.items.filter((item) => !itemIds.includes(item.id)),
    }));
    return true; // Placeholder
  },
  
  // Location methods remain synchronous for now, will need API integration similar to items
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
      console.error(\`Location with name "\${trimmedName}" already exists.\`);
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
  getLowStockItems: () => get().items.filter(item => item.quantity <= item.reorderPoint),
  
  setItems: (items) => set({ items: items.sort((a,b) => a.name.localeCompare(b.name)), error: null }),
  setLocations: (locations) => set({ locations: locations.sort((a,b) => a.name.localeCompare(b.name)), error: null }),
}));
