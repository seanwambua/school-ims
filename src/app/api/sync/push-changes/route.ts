import { NextResponse, type NextRequest } from 'next/server';
import clientPromise, { dbName } from '@/lib/mongodb';
import type { LocalChange, SyncableCollection } from '@/lib/types';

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
    const changes: LocalChange[] = await request.json();
    const collections = await getCollections();
    const now = new Date();

    const bulkOps: Record<string, any[]> = {
      items: [], locations: [], requisitions: [], fulfillments: [], purchaseOrders: [], settings: []
    };

    for (const change of changes) {
      if (!change.data && change.type !== 'delete') continue; 

      const { id, ...restOfData } = change.data || {};
      const recordId = change.id || id; 

      if (!recordId && change.type !== 'create') {
         console.warn(`Skipping change for collection ${change.collection} due to missing ID for update/delete.`);
         continue;
      }
      
      const dataWithTimestamp = { ...restOfData, id: recordId, lastUpdated: now };

      if (change.collection === 'settings') {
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
              filter: { _id: recordId },
              update: { $set: dataWithTimestamp },
              upsert: true,
            },
          });
        } else if (change.type === 'delete') {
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
    return NextResponse.json({ message: 'Changes pushed successfully.' }, { status: 200 });
  } catch (error) {
    console.error('Error pushing local changes to cloud API:', error);
    return NextResponse.json({ error: 'Failed to push changes to cloud.' }, { status: 500 });
  }
}