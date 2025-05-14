
import { NextResponse, type NextRequest } from 'next/server';
import clientPromise, { dbName } from '@/lib/mongodb';
import { itemFormSchema } from '@/lib/schemas';
import type { Item } from '@/lib/types';
import { ObjectId } from 'mongodb';
import { getAuth } from '@clerk/nextjs/server';
import { transformItemDocument } from '../route'; // Import from the parent route.ts

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  let mongoClient: import('mongodb').MongoClient | undefined;
  try {
    const { userId } = getAuth(request);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const itemId = params.id;
    if (!ObjectId.isValid(itemId)) {
      return NextResponse.json({ error: "Invalid item ID format" }, { status: 400 });
    }
    const objectId = new ObjectId(itemId);

    const body = await request.json();
    // Use .partial() for updates as not all fields are required
    const validation = itemFormSchema.partial().safeParse(body); 

    if (!validation.success) {
      return NextResponse.json({ error: "Invalid input", details: validation.error.flatten() }, { status: 400 });
    }
    
    const updates = validation.data;

    // Ensure `id` is not part of the update payload sent to MongoDB's $set
    if ('id' in updates) {
      delete (updates as any).id;
    }
     if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "No update fields provided" }, { status: 400 });
    }


    mongoClient = await clientPromise;
    const db = mongoClient.db(dbName);
    const itemsCollection = db.collection('items');

    const updatePayload: any = { ...updates };

    // Prevent updating userId (creator) and ensure lastUpdated is set
    delete updatePayload.userId; 
    updatePayload.lastUpdated = new Date();
    // Optionally add a modifiedBy field: updatePayload.modifiedBy = userId;

    const result = await itemsCollection.findOneAndUpdate(
      { _id: objectId, userId }, // Ensure user can only update their own items
      { $set: updatePayload },
      { returnDocument: 'after' } // Return the updated document
    );

    if (!result) { // Changed from !result.value to !result for Mongosh 5+ driver
      return NextResponse.json({ error: "Item not found or not authorized to update" }, { status: 404 });
    }
    
    return NextResponse.json(transformItemDocument(result), { status: 200 });

  } catch (error: any) {
    console.error(`Error updating item ${params.id}:`, error);
    let errorMessage = `Failed to update item ${params.id}.`;
    if (error.name === 'MongoServerSelectionError') {
        errorMessage = `MongoDB Connection Error: ${error.message}. Please check server logs and MongoDB Atlas connectivity.`;
    }
    return NextResponse.json({ error: errorMessage, details: error.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  let mongoClient: import('mongodb').MongoClient | undefined;
  try {
    const { userId } = getAuth(request);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const itemId = params.id;
    if (!ObjectId.isValid(itemId)) {
      return NextResponse.json({ error: "Invalid item ID format" }, { status: 400 });
    }
    const objectId = new ObjectId(itemId);

    mongoClient = await clientPromise;
    const db = mongoClient.db(dbName);
    const itemsCollection = db.collection('items');

    const result = await itemsCollection.deleteOne({ _id: objectId, userId }); // Ensure user can only delete their own items

    if (result.deletedCount === 0) {
      return NextResponse.json({ error: "Item not found or not authorized to delete" }, { status: 404 });
    }
    
    return NextResponse.json({ message: "Item deleted successfully" }, { status: 200 });

  } catch (error: any) {
    console.error(`Error deleting item ${params.id}:`, error);
    let errorMessage = `Failed to delete item ${params.id}.`;
     if (error.name === 'MongoServerSelectionError') {
        errorMessage = `MongoDB Connection Error: ${error.message}. Please check server logs and MongoDB Atlas connectivity.`;
    }
    return NextResponse.json({ error: errorMessage, details: error.message }, { status: 500 });
  }
}
