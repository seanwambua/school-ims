
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Item, StorageLocation } from '@/lib/types';
import { generateId } from '@/lib/utils';
import type { ItemFormValues, LocationFormValues } from '@/lib/schemas';
import { encryptedLocalStorage } from '@/lib/encryptedStateStorage';
import { getDisplayValue, prepareOptionalValueForStorage, prepareValueForStorage } from '@/lib/utils';


export interface BatchItemUpdates extends Partial<Pick<Item, 'category' | 'unit' | 'location' | 'supplier' | 'reorderPoint'>> {}

interface InventoryState {
  items: Item[];
  locations: StorageLocation[];
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date;


  fetchItems: () => Promise<void>;
  addItem: (itemData: ItemFormValues) => Item; 
  updateItem: (itemId: string, itemData: Partial<Omit<ItemFormValues, 'id' | 'lastUpdated'>>) => boolean; 
  batchUpdateItems: (itemIds: string[], updates: BatchItemUpdates) => boolean; 
  deleteItem: (itemId: string) => boolean; 
  deleteMultipleItems: (itemIds: string[]) => boolean; 
  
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

const inventoryDateFields = ['lastUpdated'];

export const useInventoryStore = create(
  persist<InventoryState>(
    (set, get) => ({
      items: initialMockItems,
      locations: initialMockLocations, 
      isLoading: false,
      error: null,
      lastUpdated: new Date(0),


      fetchItems: async () => {
        set({ isLoading: true, error: null });
        // Simulate API call
        // For now, just use existing items and sort
        set({ isLoading: false, items: get().items.sort((a, b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), lastUpdated: new Date() }); 
      },

      addItem: (itemData) => {
        const newItem: Item = {
          id: generateId('item'),
          name: prepareValueForStorage(itemData.name)!,
          description: prepareOptionalValueForStorage(itemData.description),
          category: prepareValueForStorage(itemData.category)!,
          quantity: itemData.quantity,
          unit: prepareValueForStorage(itemData.unit)!,
          reorderPoint: itemData.reorderPoint || 0,
          location: prepareOptionalValueForStorage(itemData.location),
          supplier: prepareOptionalValueForStorage(itemData.supplier),
          lastUpdated: new Date(),
        };
        set((state) => ({
          items: [newItem, ...state.items].sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))),
          error: null,
          lastUpdated: new Date()
        }));
        return newItem;
      },

      updateItem: (itemId, itemData) => {
        let success = false;
        set(state => {
          const itemExists = state.items.some(item => item.id === itemId);
          if (!itemExists) {
            console.error(`Item with ID ${itemId} not found for update.`);
            return { error: `Item with ID ${itemId} not found.`, lastUpdated: new Date() };
          }
          const updatedItems = state.items.map(item => 
            item.id === itemId ? { 
              ...item, 
              ...itemData,
              name: itemData.name ? prepareValueForStorage(itemData.name)! : item.name,
              description: itemData.description !== undefined ? prepareOptionalValueForStorage(itemData.description) : item.description,
              category: itemData.category ? prepareValueForStorage(itemData.category)! : item.category,
              unit: itemData.unit ? prepareValueForStorage(itemData.unit)! : item.unit,
              location: itemData.location !== undefined ? prepareOptionalValueForStorage(itemData.location) : item.location,
              supplier: itemData.supplier !== undefined ? prepareOptionalValueForStorage(itemData.supplier) : item.supplier,
              lastUpdated: new Date() 
            } : item
          ).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name)));
          success = true;
          return { items: updatedItems, error: null, lastUpdated: new Date() };
        });
        return success;
      },

      batchUpdateItems: (itemIds, updates) => {
        set(state => {
          const updatedItems = state.items.map(item => {
            if (itemIds.includes(item.id)) {
              const newUpdates: Partial<Item> = { ...updates, lastUpdated: new Date() };
              if (updates.category) newUpdates.category = prepareValueForStorage(updates.category)!;
              if (updates.unit) newUpdates.unit = prepareValueForStorage(updates.unit)!;
              if (updates.location !== undefined) newUpdates.location = prepareOptionalValueForStorage(updates.location);
              if (updates.supplier !== undefined) newUpdates.supplier = prepareOptionalValueForStorage(updates.supplier);
              return { ...item, ...newUpdates };
            }
            return item;
          }).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name)));
          return { items: updatedItems, error: null, lastUpdated: new Date() };
        });
        return true; 
      },

      deleteItem: (itemId) => {
        let success = false;
        set(state => {
          const initialLength = state.items.length;
          const updatedItems = state.items.filter(item => item.id !== itemId);
          success = updatedItems.length < initialLength;
          if (!success) console.warn(`Item with ID ${itemId} not found for deletion.`);
          return { items: updatedItems, error: success ? null : `Item with ID ${itemId} not found.`, lastUpdated: new Date() };
        });
        return success;
      },

      deleteMultipleItems: (itemIds) => {
        set(state => ({
          items: state.items.filter(item => !itemIds.includes(item.id)),
          error: null,
          lastUpdated: new Date()
        }));
        return true; 
      },
      
      addLocation: (locationData) => {
        const plainName = locationData.name.trim();
        if (!plainName) {
          set({error: "Location name cannot be empty.", lastUpdated: new Date()});
          return null;
        }
        const existingLocation = get().locations.find(
          (loc) => getDisplayValue(loc.name).toLowerCase() === plainName.toLowerCase()
        );
        if (existingLocation) {
          set({error: `Location with name "${plainName}" already exists.`, lastUpdated: new Date()});
          return null;
        }
        const newLocation: StorageLocation = {
          id: generateId('loc'),
          name: prepareValueForStorage(plainName)!,
          description: prepareOptionalValueForStorage(locationData.description),
          lastUpdated: new Date(),
        };
        set((state) => ({ locations: [...state.locations, newLocation].sort((a, b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), error: null, lastUpdated: new Date() }));
        return newLocation;
      },
      updateLocation: (locationId, locationData) => {
        set((state) => ({
          locations: state.locations.map((loc) =>
            loc.id === locationId ? { 
              ...loc, 
              name: locationData.name ? prepareValueForStorage(locationData.name)! : loc.name,
              description: locationData.description !== undefined ? prepareOptionalValueForStorage(locationData.description) : loc.description,
              lastUpdated: new Date() 
            } : loc
          ).sort((a, b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))),
          error: null,
          lastUpdated: new Date()
        }));
      },
      deleteLocation: (locationId) => {
        set((state) => ({
          locations: state.locations.filter((loc) => loc.id !== locationId),
          error: null,
          lastUpdated: new Date()
        }));
      },
      deleteMultipleLocations: (locationIds) => {
        set((state) => ({
          locations: state.locations.filter((loc) => !locationIds.includes(loc.id)),
          error: null,
          lastUpdated: new Date()
        }));
      },

      getItemById: (itemId: string) => get().items.find(item => item.id === itemId),
      getLocationById: (locationId: string) => get().locations.find(loc => loc.id === locationId),
      getLowStockItems: () => get().items.filter(item => item.quantity <= (item.reorderPoint || 0)),
      
      setItems: (items) => set({ items: items.map(i => ({...i, lastUpdated: i.lastUpdated ? new Date(i.lastUpdated) : new Date() })).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), error: null, isLoading: false, lastUpdated: new Date() }),
      setLocations: (locations) => set({ locations: locations.map(l => ({...l, lastUpdated: l.lastUpdated ? new Date(l.lastUpdated) : new Date()})).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), error: null, isLoading: false, lastUpdated: new Date() }),
    }),
    {
      name: 'inventory-storage',
      storage: createJSONStorage(() => encryptedLocalStorage, {
        replacer: (key, value) => {
          if (inventoryDateFields.includes(key) && value instanceof Date) {
            return value.toISOString();
          }
          if (key === 'items' && Array.isArray(value)) {
            return value.map(item => ({
              ...item,
              lastUpdated: item.lastUpdated instanceof Date ? item.lastUpdated.toISOString() : item.lastUpdated,
            }));
          }
          if (key === 'locations' && Array.isArray(value)) {
            return value.map(loc => ({
              ...loc,
              lastUpdated: loc.lastUpdated instanceof Date ? loc.lastUpdated.toISOString() : loc.lastUpdated,
            }));
          }
          return value;
        },
        reviver: (key, value) => {
          if (inventoryDateFields.includes(key) && typeof value === 'string') {
            const d = new Date(value);
            if (!isNaN(d.getTime())) return d;
          }
          if (key === 'items' && Array.isArray(value)) {
            return value.map((item: any) => {
              const revivedItem = { ...item };
              if (item.lastUpdated && typeof item.lastUpdated === 'string') {
                const d = new Date(item.lastUpdated);
                if (!isNaN(d.getTime())) revivedItem.lastUpdated = d;
                else revivedItem.lastUpdated = new Date(0); 
              } else if (!item.lastUpdated) {
                revivedItem.lastUpdated = new Date(0);
              }
              return revivedItem;
            });
          }
          if (key === 'locations' && Array.isArray(value)) {
            return value.map((loc: any) => {
              const revivedLoc = { ...loc };
              if (loc.lastUpdated && typeof loc.lastUpdated === 'string') {
                 const d = new Date(loc.lastUpdated);
                if (!isNaN(d.getTime())) revivedLoc.lastUpdated = d;
                else revivedLoc.lastUpdated = new Date(0);
              } else if (!loc.lastUpdated) {
                 revivedLoc.lastUpdated = new Date(0);
              }
              return revivedLoc;
            });
          }
          return value;
        },
      }),
      version: 1, 
      migrate: (persistedState: unknown, version: number) => {
        console.log(`Migrating inventory-storage from version ${version}`);
        return persistedState as InventoryState;
      },
    }
  )
);

