import { NextResponse, type NextRequest } from 'next/server';
import clientPromise, { dbName } from '@/lib/mongodb';
import type { AllLocalData, AllCloudData } from '@/lib/types';

const SYNC_METADATA_COLLECTION = 'sync_metadata';
const SYNC_METADATA_DOC_ID = 'last_sync_info';

interface SyncMetadata {
  _id: string;
  lastSuccessfulSync?: Date;
}

async function getCollections() {
  const client = await clientPromise;
  const db = client.db(dbName);
  return {
    db,
    items: db.collection('items'),
    locations: db.collection('locations'),
    requisitions: db.collection('requisitions'),
    fulfillments: db.collection('fulfillments'),
    purchaseOrders: db.collection('purchase_orders'),
    settings: db.collection('settings'),
    syncMetadata: db.collection<SyncMetadata>(SYNC_METADATA_COLLECTION),
  };
}

export async function POST(request: NextRequest) {
  try {
    const allLocalData: AllLocalData = await request.json();
    const { items, locations, requisitions, fulfillments, purchaseOrders, settings, syncMetadata } = await getCollections();
    const now = new Date();

    const upsertMany = async (collection: any, dataArray: any[]) => {
      if (!dataArray || dataArray.length === 0) return [];
      const operations = dataArray.map(item => {
        const { id, ...rest } = item;
        return {
          updateOne: {
            filter: { _id: id }, // Using app-generated ID as _id
            update: { $set: { ...rest, id, lastUpdated: new Date(item.lastUpdated || now) } },
            upsert: true,
          },
        };
      });
      await collection.bulkWrite(operations);
      return dataArray.map(d => ({...d, lastUpdated: new Date(d.lastUpdated || now)}));
    };
    
    const results: Partial<AllCloudData> = {};
    results.items = await upsertMany(items, allLocalData.items);
    results.locations = await upsertMany(locations, allLocalData.locations);
    results.requisitions = await upsertMany(requisitions, allLocalData.requisitions);
    results.fulfillments = await upsertMany(fulfillments, allLocalData.fulfillments);
    results.purchaseOrders = await upsertMany(purchaseOrders, allLocalData.purchaseOrders);
    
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
    return NextResponse.json(results as AllCloudData, { status: 200 });
  } catch (error) {
    console.error('Error pushing all local data to cloud API:', error);
    return NextResponse.json({ error: 'Failed to push all data to cloud.' }, { status: 500 });
  }
}