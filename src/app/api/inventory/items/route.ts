
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { itemFormSchema } from '@/lib/schemas';
import type { Item } from '@prisma/client'; // Use Prisma generated types

// GET all items
export async function GET(request: NextRequest) {
  try {
    const items = await prisma.item.findMany({
      orderBy: { name: 'asc' },
      include: { location: true }, // Include location details if relation is defined
    });
    return NextResponse.json(items);
  } catch (error: any) {
    console.error('API Error fetching items:', error);
    return NextResponse.json({ message: 'Failed to fetch items', error: error.message }, { status: 500 });
  }
}

// POST a new item
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = itemFormSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ message: 'Invalid item data', errors: validation.error.format() }, { status: 400 });
    }

    const { name, description, category, quantity, unit, reorderPoint, location, supplier } = validation.data;

    // If location is provided as a name, find its ID. If it's an ID, use it.
    let locationIdToLink: string | undefined = undefined;
    if (location) {
      const existingLocation = await prisma.storageLocation.findUnique({
        where: { name: location }, // Assuming location name is unique
      });
      if (existingLocation) {
        locationIdToLink = existingLocation.id;
      } else {
        // Optionally create the location if it doesn't exist, or return an error
        // For now, let's assume if a name is provided, it must exist or linking will fail/be null
        // Or, if `location` is intended to be an ID already, this lookup isn't needed.
        // The schema uses `locationId` on Item model, so `location` field from form should be resolved to an ID.
        // This example assumes `location` from the form is the *name* of the location.
        // A more robust solution might check if `location` is a UUID, then use it as ID, else treat as name.
        console.warn(`Location name "${location}" not found. Item will be created without a location link or with a new one if your logic supports it.`);
        // If you want to create location if not exists:
        // const newLoc = await prisma.storageLocation.create({ data: { name: location } });
        // locationIdToLink = newLoc.id;
      }
    }
    
    const newItem = await prisma.item.create({
      data: {
        name,
        description,
        category,
        quantity,
        unit,
        reorderPoint,
        supplier,
        locationId: locationIdToLink, // Link to location by ID
      },
      include: { location: true },
    });
    
    return NextResponse.json(newItem, { status: 201 });

  } catch (error: any) {
    console.error('API Error creating item:', error);
    if (error.code === 'P2002' && error.meta?.target?.includes('name')) { // Prisma unique constraint violation
        return NextResponse.json({ message: 'Failed to create item. An item with this name already exists.', error: error.message }, { status: 409 });
    }
    return NextResponse.json({ message: 'Failed to create item', error: error.message }, { status: 500 });
  }
}
