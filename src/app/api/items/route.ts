
import { NextResponse, type NextRequest } from 'next/server';
import clientPromise, { dbName } from '@/lib/mongodb';
import { itemFormSchema } from '@/lib/schemas'; // Zod schema for item
import type { Item } from '@/lib/types';
import { ObjectId } from 'mongodb';
import { getAuth } from '@clerk/nextjs/server';

// Helper to transform MongoDB document to Item type
export function transformItemDocument(doc: any): Item {
  return {
    id: doc._id.toString(),
    name: doc.name,
    description: doc.description,
    category: doc.category,
    quantity: doc.quantity,
    unit: doc.unit,
    reorderPoint: doc.reorderPoint || 0, // Ensure reorderPoint has a default
    supplier: doc.supplier,
    location: doc.location,
    lastUpdated: new Date(doc.lastUpdated),
  };
}

export async function GET(request: NextRequest) {
  let mongoClient: import('mongodb').MongoClient | undefined;
  try {
    const { userId } = getAuth(request);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    mongoClient = await clientPromise;
    const db = mongoClient.db(dbName);
    const itemsCollection = db.collection('items');
    
    // Optionally, filter items by userId if your application requires multi-tenancy for items
    // const itemsCursor = itemsCollection.find({ userId }); 
    const itemsCursor = itemsCollection.find({}); // For now, fetch all items
    const itemsArray = await itemsCursor.toArray();
    
    const transformedItems = itemsArray.map(transformItemDocument);

    return NextResponse.json(transformedItems);
  } catch (error: any) {
    console.error("Error fetching items:", error);
    let errorMessage = "Failed to fetch items.";
    if (error.name === 'MongoServerSelectionError') {
        errorMessage = `MongoDB Connection Error: ${error.message}. Please check server logs and MongoDB Atlas connectivity.`;
    }
    return NextResponse.json({ error: errorMessage, details: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  let mongoClient: import('mongodb').MongoClient | undefined;
  try {
    const { userId } = getAuth(request);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validation = itemFormSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ error: "Invalid input", details: validation.error.flatten() }, { status: 400 });
    }
    
    const newItemData = validation.data;

    mongoClient = await clientPromise;
    const db = mongoClient.db(dbName);
    const itemsCollection = db.collection('items');

    // Check if an item with the same name and description (if provided) already exists for this user
    // This is a simple check; more complex uniqueness might involve other fields or be handled at schema level
    const queryByName: any = { name: newItemData.name, userId };
    if (newItemData.description) {
        queryByName.description = newItemData.description;
    } else {
        queryByName.description = { $in: [null, ""] }; // Match if description is null or empty
    }
    const existingItemByName = await itemsCollection.findOne(queryByName);
    if (existingItemByName) {
        return NextResponse.json({ error: `An item with the name "${newItemData.name}" ${newItemData.description ? `and description "${newItemData.description}"` : ''} already exists.` }, { status: 409 });
    }


    const documentToInsert = {
      ...newItemData,
      _id: new ObjectId(), 
      lastUpdated: new Date(),
      userId, // Associate item with the user who created it
    };
    
    // Remove schema-only 'id' if present from newItemData, as MongoDB uses _id
    if ('id' in documentToInsert) delete (documentToInsert as any).id;


    const result = await itemsCollection.insertOne(documentToInsert);
    
    if (!result.insertedId) {
        return NextResponse.json({ error: "Failed to create item in database" }, { status: 500 });
    }

    const insertedDoc = await itemsCollection.findOne({ _id: result.insertedId });
    if (!insertedDoc) {
        return NextResponse.json({ error: "Failed to retrieve created item" }, { status: 500 });
    }
    
    return NextResponse.json(transformItemDocument(insertedDoc), { status: 201 });

  } catch (error: any) {
    console.error("Error creating item:", error);
    let errorMessage = "Failed to create item.";
    if (error.name === 'MongoServerSelectionError') {
        errorMessage = `MongoDB Connection Error: ${error.message}. Please check server logs and MongoDB Atlas connectivity.`;
    } else if (error.code === 11000) { // Duplicate key error
        errorMessage = "An item with similar identifying fields already exists.";
        return NextResponse.json({ error: errorMessage, details: error.message }, { status: 409 });
    }
    return NextResponse.json({ error: errorMessage, details: error.message }, { status: 500 });
  }
}

