
import { NextResponse, type NextRequest } from 'next/server';
import clientPromise, { dbName } from '@/lib/mongodb';
import { itemFormSchema } from '@/lib/schemas'; // Zod schema for item
import type { Item } from '@/lib/types';
import { ObjectId } from 'mongodb';
import { getAuth } from '@clerk/nextjs/server';

// Helper to transform MongoDB document to Item type
function transformItemDocument(doc: any): Item {
  return {
    id: doc._id.toString(),
    name: doc.name,
    description: doc.description,
    category: doc.category,
    quantity: doc.quantity,
    unit: doc.unit,
    reorderPoint: doc.reorderPoint,
    supplier: doc.supplier,
    location: doc.location,
    lastUpdated: new Date(doc.lastUpdated),
  };
}

export async function GET(request: NextRequest) {
  try {
    // Optional: Add Clerk authentication check if needed for GET
    // const { userId } = getAuth(request);
    // if (!userId) {
    //   return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    // }

    const client = await clientPromise;
    const db = client.db(dbName);
    const itemsCollection = db.collection('items');
    
    const itemsCursor = itemsCollection.find({});
    const itemsArray = await itemsCursor.toArray();
    
    const transformedItems = itemsArray.map(transformItemDocument);

    return NextResponse.json(transformedItems);
  } catch (error) {
    console.error("Error fetching items:", error);
    return NextResponse.json({ error: "Failed to fetch items" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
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

    const client = await clientPromise;
    const db = client.db(dbName);
    const itemsCollection = db.collection('items');

    const documentToInsert = {
      ...newItemData,
      _id: new ObjectId(), // Generate new ObjectId for MongoDB
      lastUpdated: new Date(),
      userId, // Associate item with the user
    };
    // Remove schema-only 'id' if present, as MongoDB uses _id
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

  } catch (error) {
    console.error("Error creating item:", error);
    return NextResponse.json({ error: "Failed to create item" }, { status: 500 });
  }
}
