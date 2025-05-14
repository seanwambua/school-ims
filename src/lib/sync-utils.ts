// src/lib/sync-utils.ts
import type { AllLocalData, AllCloudData, LocalChange, CloudChange, Item, StorageLocation, Requisition, Fulfillment, PurchaseOrder, StaffMember, Grade, SyncableCollection } from './types';
import { useInventoryStore, useSettingsStore, useRequisitionStore, useFulfillmentStore, usePurchaseOrderStore } from './store';

export function getAllLocalDataFromStores(): AllLocalData {
    const inventory = useInventoryStore.getState();
    const settings = useSettingsStore.getState();
    const requisitions = useRequisitionStore.getState();
    const fulfillments = useFulfillmentStore.getState();
    const purchaseOrders = usePurchaseOrderStore.getState();

    return {
        items: inventory.items.map(i => ({...i, lastUpdated: new Date(i.lastUpdated)})),
        locations: inventory.locations.map(l => ({...l, lastUpdated: new Date(l.lastUpdated)})),
        requisitions: requisitions.requisitions.map(r => ({...r, lastUpdated: new Date(r.lastUpdated)})),
        fulfillments: fulfillments.fulfillments.map(f => ({...f, lastUpdated: new Date(f.lastUpdated)})),
        purchaseOrders: purchaseOrders.purchaseOrders.map(p => ({...p, lastUpdated: new Date(p.lastUpdated)})),
        settings: {
            categories: settings.categories,
            units: settings.units,
            suppliers: settings.suppliers,
            staffMembers: settings.staffMembers.map(s => ({...s, lastUpdated: new Date(s.lastUpdated)})),
            grades: settings.grades.map(g => ({...g, lastUpdated: new Date(g.lastUpdated)})),
            lastUpdated: new Date(settings.lastUpdated), // Ensure this is the overall settings lastUpdated
        }
    };
}

// Simplified diffing logic
export function compareAndDiffData(
    localData: AllLocalData,
    cloudData: AllCloudData,
    lastSyncTimestamp: Date | null
): { localChangesToPush: LocalChange[], cloudChangesToApplyLocally: CloudChange[] } {
    const localChangesToPush: LocalChange[] = [];
    const cloudChangesToApplyLocally: CloudChange[] = [];
    const now = new Date();

    const diffCollection = <T extends { id: string, lastUpdated: Date }>(
        localItems: T[],
        cloudItems: T[],
        collectionName: Exclude<SyncableCollection, 'settings'> // Regular collections
    ) => {
        const localMap = new Map(localItems.map(item => [item.id, item]));
        const cloudMap = new Map(cloudItems.map(item => [item.id, item]));

        // Check local items against cloud
        localItems.forEach(localItem => {
            const cloudItem = cloudMap.get(localItem.id);
            if (!cloudItem) { 
                localChangesToPush.push({ type: 'create', collection: collectionName, id: localItem.id, data: localItem });
            } else if (new Date(localItem.lastUpdated).getTime() > new Date(cloudItem.lastUpdated).getTime()) {
                 if (!lastSyncTimestamp || new Date(localItem.lastUpdated) > lastSyncTimestamp) {
                    localChangesToPush.push({ type: 'update', collection: collectionName, id: localItem.id, data: localItem });
                }
            }
        });

        // Check cloud items against local
        cloudItems.forEach(cloudItem => {
            const localItem = localMap.get(cloudItem.id);
            if (!localItem) { 
                cloudChangesToApplyLocally.push({ type: 'create', collection: collectionName, id: cloudItem.id, data: cloudItem });
            } else if (new Date(cloudItem.lastUpdated).getTime() > new Date(localItem.lastUpdated).getTime()) {
                 if (!lastSyncTimestamp || new Date(cloudItem.lastUpdated) > lastSyncTimestamp) {
                    cloudChangesToApplyLocally.push({ type: 'update', collection: collectionName, id: cloudItem.id, data: cloudItem });
                }
            }
            // Deletes from cloud: if cloud item not in local and cloudItem.lastUpdated is very old or has a deleted flag (not implemented here)
            // For simplicity, we assume cloud is source of truth for deletes unless specific delete markers are used.
        });
    };

    diffCollection(localData.items, cloudData.items, 'items');
    diffCollection(localData.locations, cloudData.locations, 'locations');
    diffCollection(localData.requisitions, cloudData.requisitions, 'requisitions');
    diffCollection(localData.fulfillments, cloudData.fulfillments, 'fulfillments');
    diffCollection(localData.purchaseOrders, cloudData.purchaseOrders, 'purchaseOrders');
    
    // Diff settings (main document and its arrays of objects with IDs)
    const localSettingsTimestamp = new Date(localData.settings.lastUpdated);
    const cloudSettingsTimestamp = new Date(cloudData.settings.lastUpdated);

    let settingsChanged = false;
    // Compare simple arrays (categories, units, suppliers)
    if (JSON.stringify(localData.settings.categories.sort()) !== JSON.stringify(cloudData.settings.categories.sort()) ||
        JSON.stringify(localData.settings.units.sort()) !== JSON.stringify(cloudData.settings.units.sort()) ||
        JSON.stringify(localData.settings.suppliers.sort()) !== JSON.stringify(cloudData.settings.suppliers.sort())) {
        settingsChanged = true;
    }

    // Diff StaffMembers (array within settings)
    const staffChanges = diffSubCollection(localData.settings.staffMembers, cloudData.settings.staffMembers, 'settings', lastSyncTimestamp);
    if (staffChanges.local.length > 0 || staffChanges.cloud.length > 0) settingsChanged = true;
    localChangesToPush.push(...staffChanges.local);
    cloudChangesToApplyLocally.push(...staffChanges.cloud);

    // Diff Grades (array within settings)
    const gradeChanges = diffSubCollection(localData.settings.grades, cloudData.settings.grades, 'settings', lastSyncTimestamp);
    if (gradeChanges.local.length > 0 || gradeChanges.cloud.length > 0) settingsChanged = true;
    localChangesToPush.push(...gradeChanges.local);
    cloudChangesToApplyLocally.push(...gradeChanges.cloud);


    if (settingsChanged || localSettingsTimestamp > cloudSettingsTimestamp) {
      if (!lastSyncTimestamp || localSettingsTimestamp > lastSyncTimestamp) {
        const existingSettingsPushIndex = localChangesToPush.findIndex(c => c.collection === 'settings' && c.id === 'main_settings');
        const settingsPayload = {
            categories: localData.settings.categories,
            units: localData.settings.units,
            suppliers: localData.settings.suppliers,
            staffMembers: localData.settings.staffMembers, // Push the whole array
            grades: localData.settings.grades, // Push the whole array
            lastUpdated: localData.settings.lastUpdated
        };
        if (existingSettingsPushIndex > -1) {
            localChangesToPush[existingSettingsPushIndex].data = { ...localChangesToPush[existingSettingsPushIndex].data, ...settingsPayload };
        } else {
            localChangesToPush.push({ type: 'update', collection: 'settings', id: 'main_settings', data: settingsPayload});
        }
      }
    } else if (cloudSettingsTimestamp > localSettingsTimestamp) {
      if (!lastSyncTimestamp || cloudSettingsTimestamp > lastSyncTimestamp) {
        const existingSettingsApplyIndex = cloudChangesToApplyLocally.findIndex(c => c.collection === 'settings' && c.id === 'main_settings');
        const settingsPayload = {
            categories: cloudData.settings.categories,
            units: cloudData.settings.units,
            suppliers: cloudData.settings.suppliers,
            staffMembers: cloudData.settings.staffMembers, // Apply the whole array
            grades: cloudData.settings.grades, // Apply the whole array
            lastUpdated: cloudData.settings.lastUpdated
        };
        if (existingSettingsApplyIndex > -1) {
            cloudChangesToApplyLocally[existingSettingsApplyIndex].data = { ...cloudChangesToApplyLocally[existingSettingsApplyIndex].data, ...settingsPayload };
        } else {
            cloudChangesToApplyLocally.push({ type: 'update', collection: 'settings', id: 'main_settings', data: settingsPayload });
        }
      }
    }

    return { localChangesToPush, cloudChangesToApplyLocally };
}


// Helper for sub-collections within the settings object (like staffMembers, grades)
function diffSubCollection<T extends { id: string, lastUpdated: Date }>(
  localItems: T[],
  cloudItems: T[],
  parentCollectionName: 'settings', // Explicitly for settings sub-arrays
  lastSyncTimestamp: Date | null
): { local: LocalChange[], cloud: CloudChange[] } {
  const localChanges: LocalChange[] = [];
  const cloudChanges: CloudChange[] = [];
  const localMap = new Map(localItems.map(item => [item.id, item]));
  const cloudMap = new Map(cloudItems.map(item => [item.id, item]));

  localItems.forEach(localItem => {
    const cloudItem = cloudMap.get(localItem.id);
    if (!cloudItem) {
      // This item is new locally or deleted in cloud. For simplicity, treat as local create.
      // More sophisticated logic would check lastSyncTimestamp to differentiate.
      // For settings sub-arrays, we'll typically push the entire array, so granular create/delete is less critical here.
    } else if (new Date(localItem.lastUpdated).getTime() > new Date(cloudItem.lastUpdated).getTime()) {
      if (!lastSyncTimestamp || new Date(localItem.lastUpdated) > lastSyncTimestamp) {
        // Local is newer
      }
    }
  });

  cloudItems.forEach(cloudItem => {
    const localItem = localMap.get(cloudItem.id);
    if (!localItem) {
      // This item is new in cloud or deleted locally.
    } else if (new Date(cloudItem.lastUpdated).getTime() > new Date(localItem.lastUpdated).getTime()) {
      if (!lastSyncTimestamp || new Date(cloudItem.lastUpdated) > lastSyncTimestamp) {
        // Cloud is newer
      }
    }
  });
  // For settings sub-arrays, we will push/pull the entire parent settings object
  // if any part of it (including these sub-arrays) has changed relative to the overall lastUpdated.
  // So, we don't need to generate granular local/cloud changes for these sub-arrays here.
  // The main settings diff logic will handle pushing/pulling the whole settings object.
  return { local: [], cloud: [] }; // Simplified for now
}


export function applyCloudChangesToLocalStores(changes: CloudChange[]): void {
    const inventoryStore = useInventoryStore.getState();
    const settingsStore = useSettingsStore.getState();
    const requisitionStore = useRequisitionStore.getState();
    const fulfillmentStore = useFulfillmentStore.getState();
    const poStore = usePurchaseOrderStore.getState();

    const collections: { [K in SyncableCollection]?: CloudChange[] } = {};
    changes.forEach(change => {
        if (!collections[change.collection]) {
            collections[change.collection] = [];
        }
        collections[change.collection]!.push(change);
    });

    const processCollection = <T extends { id: string, lastUpdated: Date }>(
        currentLocalItems: T[],
        changesForCollection: CloudChange[],
        setStoreState: (newItems: T[]) => void,
        dateFieldsToConvert: (keyof T)[] = []
    ) => {
        let newItems = [...currentLocalItems];
        changesForCollection.forEach(change => {
            const index = newItems.findIndex(i => i.id === change.id);
            const changeDataWithDateObjects = {
                ...change.data,
                lastUpdated: new Date(change.data.lastUpdated),
            };
            dateFieldsToConvert.forEach(dateField => {
                if (change.data[dateField]) {
                    (changeDataWithDateObjects as any)[dateField] = new Date(change.data[dateField]);
                }
            });

            if (change.type === 'create' || (change.type === 'update' && index === -1)) {
                newItems.push(changeDataWithDateObjects as T);
            } else if (change.type === 'update' && index !== -1) {
                newItems[index] = changeDataWithDateObjects as T;
            } else if (change.type === 'delete') {
                if (index !== -1) newItems.splice(index, 1);
            }
        });
        setStoreState(newItems);
    };

    if (collections.items) processCollection(inventoryStore.items, collections.items, inventoryStore.setItems);
    if (collections.locations) processCollection(inventoryStore.locations, collections.locations, inventoryStore.setLocations);
    if (collections.requisitions) processCollection(requisitionStore.requisitions, collections.requisitions, requisitionStore.setRequisitions, ['dateRequested', 'dateApproved', 'dateIssued']);
    if (collections.fulfillments) processCollection(fulfillmentStore.fulfillments, collections.fulfillments, fulfillmentStore.setFulfillments, ['dateIssued']);
    if (collections.purchaseOrders) processCollection(poStore.purchaseOrders, collections.purchaseOrders, poStore.setPurchaseOrders, ['dateGenerated', 'dateApproved', 'dateOrdered', 'dateReceived', 'dateCancelled']);
    
    if (collections.settings) {
        const settingsChange = collections.settings.find(c => c.id === 'main_settings' && c.type === 'update');
        if (settingsChange && settingsChange.data) {
            const cloudSettingsData = settingsChange.data;
            settingsStore.setSettings({
                categories: cloudSettingsData.categories || settingsStore.categories,
                units: cloudSettingsData.units || settingsStore.units,
                suppliers: cloudSettingsData.suppliers || settingsStore.suppliers,
                staffMembers: (cloudSettingsData.staffMembers || []).map((s: StaffMember) => ({ ...s, lastUpdated: new Date(s.lastUpdated) })),
                grades: (cloudSettingsData.grades || []).map((g: Grade) => ({ ...g, lastUpdated: new Date(g.lastUpdated) })),
                lastUpdated: new Date(cloudSettingsData.lastUpdated),
            });
        }
    }
}
