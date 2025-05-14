import { NextResponse } from 'next/server';
import clientPromise, { dbName } from '@/lib/mongodb';

const SYNC_METADATA_COLLECTION = 'sync_metadata';
const SYNC_METADATA_DOC_ID = 'last_sync_info';

export async function GET() {
  try {
    const client = await clientPromise; // This might throw if connection failed during initialization
    const db = client.db(dbName);
    const syncMetadata = db.collection(SYNC_METADATA_COLLECTION);
    const itemsCollection = db.collection('items');

    const metadata = await syncMetadata.findOne({ _id: SYNC_METADATA_DOC_ID });
    // Use estimatedDocumentCount for potentially faster, less precise count if exact isn't needed for "initial" check.
    // Or, if 'items' collection might not exist, handle that:
    let itemsCount = 0;
    try {
        const collectionExists = await db.listCollections({ name: 'items' }).hasNext();
        if (collectionExists) {
            itemsCount = await itemsCollection.countDocuments();
        }
    } catch (countError) {
        console.warn("Could not count items collection, assuming 0 for initial sync check:", countError);
        // Potentially, this itself could be a connection issue, but the primary clientPromise should catch broader failures.
    }
    
    const isInitial = !metadata || itemsCount === 0;
    return NextResponse.json({ isInitial });
  } catch (error: any) { 
    console.error('Error in /api/sync/check-initial GET:', error); 
    let detailMessage = 'Failed to check sync status due to an internal server error.';
    
    // Check for common MongoDB connection error names or messages
    if (error.name === 'MongoNetworkError' || 
        error.name === 'MongoServerSelectionError' || 
        (error.message && (error.message.toLowerCase().includes('ssl') || error.message.toLowerCase().includes('tls')))) {
      detailMessage = `Failed to connect to the database. Please check your MongoDB URI, IP whitelist, and network configuration. Ensure your '.env.local' file has the correct MONGODB_URI. Original error: ${error.message}`;
    } else if (error.message && error.message.includes('ECONNREFUSED')) {
        detailMessage = `Database connection refused. Ensure MongoDB is running and accessible. Original error: ${error.message}`;
    }
    
    // Log the full error server-side for debugging
    console.error(`Detailed error for /api/sync/check-initial: Name: ${error.name}, Message: ${error.message}, Code: ${error.code}`); // Removed stack for brevity, can be added back
    
    return NextResponse.json({ error: detailMessage }, { status: 500 });
  }
}
