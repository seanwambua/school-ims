import { NextResponse } from 'next/server';
import clientPromise, { dbName } from '@/lib/mongodb';

const SYNC_METADATA_COLLECTION = 'sync_metadata';
const SYNC_METADATA_DOC_ID = 'last_sync_info';

export async function GET() {
  try {
    const client = await clientPromise;
    const db = client.db(dbName);
    const syncMetadata = db.collection(SYNC_METADATA_COLLECTION);
    const itemsCollection = db.collection('items');

    const metadata = await syncMetadata.findOne({ _id: SYNC_METADATA_DOC_ID });
    const itemsCount = await itemsCollection.countDocuments();
    
    const isInitial = !metadata || itemsCount === 0;
    return NextResponse.json({ isInitial });
  } catch (error) {
    console.error('Error checking initial sync API:', error);
    return NextResponse.json({ error: 'Failed to check sync status.' }, { status: 500 });
  }
}