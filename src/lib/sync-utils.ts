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
            lastUpdated: new Date(settings.settingsLastUpdated),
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
        collectionName: Exclude<SyncableCollection, 'settings'>
    ) => {
        const localMap = new Map(localItems.map(item => [item.id, item]));
        const cloudMap = new Map(cloudItems.map(item => [item.id, item]));

        // Check local items against cloud
        for (const localItem of localItems) {
            const cloudItem = cloudMap.get(localItem.id);
            if (!cloudItem) { // New local item
                localChangesToPush.push({ type: 'create', collection: collectionName, id: localItem.id, data: localItem });
            } else if (new Date(localItem.lastUpdated) > new Date(cloudItem.lastUpdated)) {
                // Consider a small buffer for timestamp comparisons if needed
                if (!lastSyncTimestamp || new Date(localItem.lastUpdated) > lastSyncTimestamp) {
                    localChangesToPush.push({ type: 'update', collection: collectionName, id: localItem.id, data: localItem });
                }
            }
        }

        // Check cloud items against local
        for (const cloudItem of cloudItems) {
            const localItem = localMap.get(cloudItem.id);
            if (!localItem) { // New cloud item
                cloudChangesToApplyLocally.push({ type: 'create', collection: collectionName, id: cloudItem.id, data: cloudItem });
            } else if (new Date(cloudItem.lastUpdated) > new Date(localItem.lastUpdated)) {
                 if (!lastSyncTimestamp || new Date(cloudItem.lastUpdated) > lastSyncTimestamp) {
                    cloudChangesToApplyLocally.push({ type: 'update', collection: collectionName, id: cloudItem.id, data: cloudItem });
                }
            }
        }
    };

    diffCollection(localData.items, cloudData.items, 'items');
    diffCollection(localData.locations, cloudData.locations, 'locations');
    diffCollection(localData.requisitions, cloudData.requisitions, 'requisitions');
    diffCollection(localData.fulfillments, cloudData.fulfillments, 'fulfillments');
    diffCollection(localData.purchaseOrders, cloudData.purchaseOrders, 'purchaseOrders');
    
    // Diff settings (simplified: if local settings are newer, push all, if cloud is newer, apply all)
    // More granular diffing for settings arrays (categories, units, suppliers) would be complex.
    // Staff and Grades are handled by diffCollection since they have IDs and lastUpdated.
    diffCollection(localData.settings.staffMembers, cloudData.settings.staffMembers, 'settings'); // Technically pushes to 'staffMembers' part of settings
    diffCollection(localData.settings.grades, cloudData.settings.grades, 'settings'); // Same for grades

    const localSettingsTimestamp = new Date(localData.settings.lastUpdated);
    const cloudSettingsTimestamp = new Date(cloudData.settings.lastUpdated);

    if (localSettingsTimestamp > cloudSettingsTimestamp) {
        if(!lastSyncTimestamp || localSettingsTimestamp > lastSyncTimestamp) {
            // Push only non-complex arrays for now, complex objects are handled by diffCollection
            localChangesToPush.push({ type: 'update', collection: 'settings', id: 'main_settings', data: {
                categories: localData.settings.categories,
                units: localData.settings.units,
                suppliers: localData.settings.suppliers,
                // staffMembers and grades are handled by diffCollection, so they won't be included here again
                // but their lastUpdated within localData.settings is part of settings' overall lastUpdated
                lastUpdated: localData.settings.lastUpdated 
            }});
        }
    } else if (cloudSettingsTimestamp > localSettingsTimestamp) {
         if(!lastSyncTimestamp || cloudSettingsTimestamp > lastSyncTimestamp) {
            cloudChangesToApplyLocally.push({ type: 'update', collection: 'settings', id: 'main_settings', data: {
                categories: cloudData.settings.categories,
                units: cloudData.settings.units,
                suppliers: cloudData.settings.suppliers,
                lastUpdated: cloudData.settings.lastUpdated
            }});
        }
    }


    return { localChangesToPush, cloudChangesToApplyLocally };
}


export function applyCloudChangesToLocalStores(changes: CloudChange[]): void {
    const inventoryStore = useInventoryStore.getState();
    const settingsStore = useSettingsStore.getState();
    const requisitionStore = useRequisitionStore.getState();
    const fulfillmentStore = useFulfillmentStore.getState();
    const poStore = usePurchaseOrderStore.getState();

    // Group changes by collection to batch updates if stores support it
    const changesByCollection: Record<string, CloudChange[]> = {};
    for (const change of changes) {
        if (!changesByCollection[change.collection]) {
            changesByCollection[change.collection] = [];
        }
        changesByCollection[change.collection].push(change);
    }

    if (changesByCollection.items) {
        const currentItems = [...inventoryStore.items];
        changesByCollection.items.forEach(change => {
            const index = currentItems.findIndex(i => i.id === change.id);
            if (change.type === 'create' || (change.type === 'update' && index === -1) ) {
                currentItems.push({...change.data, lastUpdated: new Date(change.data.lastUpdated) });
            } else if (change.type === 'update' && index !== -1) {
                currentItems[index] = {...change.data, lastUpdated: new Date(change.data.lastUpdated) };
            } else if (change.type === 'delete') {
                if (index !== -1) currentItems.splice(index, 1);
            }
        });
        inventoryStore.setItems(currentItems);
    }
    if (changesByCollection.locations) {
        const currentLocations = [...inventoryStore.locations];
        changesByCollection.locations.forEach(change => {
             const index = currentLocations.findIndex(l => l.id === change.id);
            if (change.type === 'create' || (change.type === 'update' && index === -1)) {
                currentLocations.push({...change.data, lastUpdated: new Date(change.data.lastUpdated) });
            } else if (change.type === 'update' && index !== -1) {
                currentLocations[index] = {...change.data, lastUpdated: new Date(change.data.lastUpdated) };
            } else if (change.type === 'delete') {
                if (index !== -1) currentLocations.splice(index, 1);
            }
        });
        inventoryStore.setLocations(currentLocations);
    }
     if (changesByCollection.requisitions) {
        const currentRequisitions = [...requisitionStore.requisitions];
        changesByCollection.requisitions.forEach(change => {
             const index = currentRequisitions.findIndex(r => r.id === change.id);
            if (change.type === 'create' || (change.type === 'update' && index === -1)) {
                currentRequisitions.push({...change.data, lastUpdated: new Date(change.data.lastUpdated), dateRequested: new Date(change.data.dateRequested) });
            } else if (change.type === 'update' && index !== -1) {
                currentRequisitions[index] = {...change.data, lastUpdated: new Date(change.data.lastUpdated), dateRequested: new Date(change.data.dateRequested) };
            } else if (change.type === 'delete') {
                 if (index !== -1) currentRequisitions.splice(index, 1);
            }
        });
        requisitionStore.setRequisitions(currentRequisitions);
    }
     if (changesByCollection.fulfillments) {
        const currentFulfillments = [...fulfillmentStore.fulfillments];
        changesByCollection.fulfillments.forEach(change => {
            const index = currentFulfillments.findIndex(f => f.id === change.id);
            if (change.type === 'create' || (change.type === 'update' && index === -1)) {
                currentFulfillments.push({...change.data, lastUpdated: new Date(change.data.lastUpdated), dateIssued: new Date(change.data.dateIssued) });
            } else if (change.type === 'update' && index !== -1) {
                currentFulfillments[index] = {...change.data, lastUpdated: new Date(change.data.lastUpdated), dateIssued: new Date(change.data.dateIssued) };
            } else if (change.type === 'delete') {
                if (index !== -1) currentFulfillments.splice(index, 1);
            }
        });
        fulfillmentStore.setFulfillments(currentFulfillments);
    }
    if (changesByCollection.purchaseOrders) {
        const currentPOs = [...poStore.purchaseOrders];
        changesByCollection.purchaseOrders.forEach(change => {
            const index = currentPOs.findIndex(p => p.id === change.id);
            if (change.type === 'create' || (change.type === 'update' && index === -1)) {
                currentPOs.push({...change.data, lastUpdated: new Date(change.data.lastUpdated), dateGenerated: new Date(change.data.dateGenerated) });
            } else if (change.type === 'update' && index !== -1) {
                currentPOs[index] = {...change.data, lastUpdated: new Date(change.data.lastUpdated), dateGenerated: new Date(change.data.dateGenerated) };
            } else if (change.type === 'delete') {
                 if (index !== -1) currentPOs.splice(index, 1);
            }
        });
        poStore.setPurchaseOrders(currentPOs);
    }


    if (changesByCollection.settings) {
        // Assuming 'settings' change is always one 'update' for the whole object
        const settingsChange = changesByCollection.settings.find(c => c.id === 'main_settings' && c.type === 'update');
        if (settingsChange && settingsChange.data) {
             const cloudSettings = settingsChange.data;
             const currentStaff = [...settingsStore.staffMembers];
             const currentGrades = [...settingsStore.grades];

            // Diff staff members specifically
            (cloudSettings.staffMembers || []).forEach((cloudStaff: StaffMember) => {
                const localIndex = currentStaff.findIndex(s => s.id === cloudStaff.id);
                if (localIndex === -1) currentStaff.push({...cloudStaff, lastUpdated: new Date(cloudStaff.lastUpdated)});
                else currentStaff[localIndex] = {...cloudStaff, lastUpdated: new Date(cloudStaff.lastUpdated)};
            });
             // Remove staff not in cloud (if full sync implies this) - complex, skipping for now

            (cloudSettings.grades || []).forEach((cloudGrade: Grade) => {
                const localIndex = currentGrades.findIndex(g => g.id === cloudGrade.id);
                if (localIndex === -1) currentGrades.push({...cloudGrade, lastUpdated: new Date(cloudGrade.lastUpdated)});
                else currentGrades[localIndex] = {...cloudGrade, lastUpdated: new Date(cloudGrade.lastUpdated)};
            });

            settingsStore.setSettings({
                categories: cloudSettings.categories || settingsStore.categories,
                units: cloudSettings.units || settingsStore.units,
                suppliers: cloudSettings.suppliers || settingsStore.suppliers,
                staffMembers: currentStaff,
                grades: currentGrades,
                settingsLastUpdated: new Date(cloudSettings.lastUpdated),
            });
        }
    }
}
