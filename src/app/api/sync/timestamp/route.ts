import { NextResponse } from 'next/server';
import clientPromise, { dbName } from '@/lib/mongodb';

const SYNC_METADATA_COLLECTION = 'sync_metadata';
const SYNC_METADATA_DOC_ID = 'last_sync_info';

interface SyncMetadata {
  _id: string;
  lastSuccessfulSync?: Date;
}

export async function GET() {
  try {
    const client = await clientPromise;
    const db = client.db(dbName);
    const syncMetadataCollection = db.collection<SyncMetadata>(SYNC_METADATA_COLLECTION);
    const metadata = await syncMetadataCollection.findOne({ _id: SYNC_METADATA_DOC_ID });
    const lastSyncTimestamp = metadata?.lastSuccessfulSync || null;
    return NextResponse.json({ lastSyncTimestamp });
  } catch (error) {
    console.error('Error fetching last sync timestamp API:', error);
    return NextResponse.json({ error: 'Failed to fetch last sync timestamp.' }, { status: 500 });
  }
}