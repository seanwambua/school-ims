// src/app/actions/syncActions.ts
'use server';

import clientPromise, { dbName } from '@/lib/mongodb';
import type { AllLocalData, AllCloudData, LocalChange, Item, StorageLocation, Requisition, Fulfillment, PurchaseOrder, StaffMember, Grade } from '@/lib/types';
import { ObjectId } from 'mongodb';

const SYNC_METADATA_COLLECTION = 'sync_metadata';
const SYNC_METADATA_DOC_ID = 'last_sync_info'; // A fixed ID for the sync metadata document

interface SyncMetadata {
  _id: string;
  lastSuccessfulSync?: Date;
}

// Helper to get DB and collections
async function getCollections() {
  const client = await clientPromise;
  const db = client.db(dbName);
  return {
    db,
    items: db.collection<Item>('items'),
    locations: db.collection<StorageLocation>('locations'),
    requisitions: db.collection<Requisition>('requisitions'),
    fulfillments: db.collection<Fulfillment>('fulfillments'),
    purchaseOrders: db.collection<PurchaseOrder>('purchase_orders'),
    settings: db.collection('settings'), // Special handling for settings
    syncMetadata: db.collection<SyncMetadata>(SYNC_METADATA_COLLECTION),
  };
}

export async function checkIfInitialSyncAction(): Promise<boolean> {
  try {
    const { syncMetadata, items } = await getCollections(); // Check items as a proxy for data presence
    const metadata = await syncMetadata.findOne({ _id: SYNC_METADATA_DOC_ID });
    const itemsCount = await items.countDocuments();
    return !metadata || itemsCount === 0; // Initial if no metadata or no items
  } catch (error) {
    console.error('Error checking initial sync:', error);
    throw new Error('Failed to check sync status.');
  }
}

export async function pushAllLocalDataToCloudAction(allLocalData: AllLocalData): Promise<AllCloudData> {
  const { items, locations, requisitions, fulfillments, purchaseOrders, settings, syncMetadata } = await getCollections();
  const now = new Date();

  try {
    // Helper for upserting with string ID as _id
    const upsertMany = async (collection: any, dataArray: any[], collectionName: string) => {
      if (!dataArray || dataArray.length === 0) return [];
      const operations = dataArray.map(item => {
        const { id, ...rest } = item;
        return {
          updateOne: {
            filter: { _id: id },
            update: { $set: { ...rest, id, lastUpdated: new Date(item.lastUpdated || now) } }, // Ensure lastUpdated is set
            upsert: true,
          },
        };
      });
      await collection.bulkWrite(operations);
      // Return data as it was sent, assuming successful upsert doesn't change it significantly for initial push
      return dataArray.map(d => ({...d, lastUpdated: new Date(d.lastUpdated || now)}));
    };
    
    const results: Partial<AllCloudData> = {};
    results.items = await upsertMany(items, allLocalData.items, 'items');
    results.locations = await upsertMany(locations, allLocalData.locations, 'locations');
    results.requisitions = await upsertMany(requisitions, allLocalData.requisitions, 'requisitions');
    results.fulfillments = await upsertMany(fulfillments, allLocalData.fulfillments, 'fulfillments');
    results.purchaseOrders = await upsertMany(purchaseOrders, allLocalData.purchaseOrders, 'purchaseOrders');

    // Settings: one document
    const settingsData = {
      ...allLocalData.settings,
      lastUpdated: new Date(allLocalData.settings.lastUpdated || now),
    };
    await settings.updateOne(
        { _id: 'main_settings' }, 
        { $set: settingsData }, 
        { upsert: true }
    );
    results.settings = settingsData;


    await syncMetadata.updateOne(
      { _id: SYNC_METADATA_DOC_ID },
      { $set: { lastSuccessfulSync: now } },
      { upsert: true }
    );
    return results as AllCloudData;
  } catch (error) {
    console.error('Error pushing all local data to cloud:', error);
    throw new Error('Failed to push all data to cloud.');
  }
}

export async function fetchAllCloudDataAction(): Promise<AllCloudData> {
  const { items, locations, requisitions, fulfillments, purchaseOrders, settings } = await getCollections();
  try {
    const fetchedItems = await items.find({}).toArray();
    const fetchedLocations = await locations.find({}).toArray();
    const fetchedRequisitions = await requisitions.find({}).toArray();
    const fetchedFulfillments = await fulfillments.find({}).toArray();
    const fetchedPurchaseOrders = await purchaseOrders.find({}).toArray();
    
    const mainSettingsDoc = await settings.findOne({ _id: 'main_settings' });
    const fetchedSettings = mainSettingsDoc ? {
        categories: mainSettingsDoc.categories || [],
        units: mainSettingsDoc.units || [],
        suppliers: mainSettingsDoc.suppliers || [],
        staffMembers: (mainSettingsDoc.staffMembers || []).map((s:any) => ({...s, lastUpdated: new Date(s.lastUpdated)})),
        grades: (mainSettingsDoc.grades || []).map((g:any) => ({...g, lastUpdated: new Date(g.lastUpdated)})),
        lastUpdated: mainSettingsDoc.lastUpdated ? new Date(mainSettingsDoc.lastUpdated) : new Date(0),
    } : { categories: [], units: [], suppliers: [], staffMembers:[], grades:[], lastUpdated: new Date(0) };

    return {
      items: fetchedItems.map(doc => ({ ...doc, id: doc._id.toString(), _id: undefined, lastUpdated: new Date(doc.lastUpdated) })),
      locations: fetchedLocations.map(doc => ({ ...doc, id: doc._id.toString(), _id: undefined, lastUpdated: new Date(doc.lastUpdated) })),
      requisitions: fetchedRequisitions.map(doc => ({ ...doc, id: doc._id.toString(), _id: undefined, lastUpdated: new Date(doc.lastUpdated) })),
      fulfillments: fetchedFulfillments.map(doc => ({ ...doc, id: doc._id.toString(), _id: undefined, lastUpdated: new Date(doc.lastUpdated) })),
      purchaseOrders: fetchedPurchaseOrders.map(doc => ({ ...doc, id: doc._id.toString(), _id: undefined, lastUpdated: new Date(doc.lastUpdated) })),
      settings: fetchedSettings,
    };
  } catch (error) {
    console.error('Error fetching all cloud data:', error);
    throw new Error('Failed to fetch data from cloud.');
  }
}

export async function pushLocalChangesToCloudAction(changes: LocalChange[]): Promise<void> {
  const collections = await getCollections();
  const now = new Date();

  try {
    const bulkOps: Record<SyncableCollection, any[]> = {
      items: [], locations: [], requisitions: [], fulfillments: [], purchaseOrders: [], settings: []
    };

    for (const change of changes) {
      if (!change.data && change.type !== 'delete') continue; // Skip if no data for create/update

      const { id, ...restOfData } = change.data || {};
      const recordId = change.id || id; // Use change.id for deletes, data.id for create/update

      if (!recordId && change.type !== 'create') {
         console.warn(`Skipping change for collection ${change.collection} due to missing ID for update/delete.`);
         continue;
      }
      
      const dataWithTimestamp = { ...restOfData, id: recordId, lastUpdated: now };


      if (change.collection === 'settings') {
        // Settings are a single document; we'll just update the whole thing.
        // This assumes `change.data` is the entire settings object for 'settings' collection.
        if (change.type === 'update' && change.data) {
           await collections.settings.updateOne(
                { _id: 'main_settings' }, 
                { $set: { ...change.data, lastUpdated: now } }, 
                { upsert: true }
            );
        }
      } else {
        const collection = collections[change.collection as Exclude<SyncableCollection, 'settings'>];
        if (change.type === 'create' || change.type === 'update') {
          bulkOps[change.collection].push({
            updateOne: {
              filter: { _id: recordId }, // Use app-generated ID as _id
              update: { $set: dataWithTimestamp },
              upsert: true,
            },
          });
        } else if (change.type === 'delete') {
          // Deletes are tricky for full sync. Consider soft deletes or ensure UI handles it.
          // For now, a hard delete:
           bulkOps[change.collection].push({ deleteOne: { filter: { _id: recordId } } });
        }
      }
    }

    for (const collName in bulkOps) {
      if (bulkOps[collName as SyncableCollection].length > 0 && collName !== 'settings') {
        const collection = collections[collName as Exclude<SyncableCollection, 'settings'>];
        await collection.bulkWrite(bulkOps[collName as SyncableCollection]);
      }
    }
    
    await collections.syncMetadata.updateOne(
        { _id: SYNC_METADATA_DOC_ID },
        { $set: { lastSuccessfulSync: now } },
        { upsert: true }
    );

  } catch (error) {
    console.error('Error pushing local changes to cloud:', error);
    throw new Error('Failed to push changes to cloud.');
  }
}

export async function getLastSyncTimestampAction(): Promise<Date | null> {
    try {
        const { syncMetadata } = await getCollections();
        const metadata = await syncMetadata.findOne({ _id: SYNC_METADATA_DOC_ID });
        return metadata?.lastSuccessfulSync || null;
    } catch (error) {
        console.error('Error fetching last sync timestamp:', error);
        return null; // Return null on error, let client decide if it's initial sync
    }
}
