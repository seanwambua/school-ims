
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { itemFormSchema } from '@/lib/schemas'; // Zod schema for validation

// GET a single item by ID
export async function GET(request: NextRequest, { params }: { params: { itemId: string } }) {
  const { itemId } = params;
  try {
    const item = await prisma.item.findUnique({
      where: { id: itemId },
      include: { location: true },
    });
    if (!item) {
      return NextResponse.json({ message: 'Item not found' }, { status: 404 });
    }
    return NextResponse.json(item);
  } catch (error: any) {
    console.error(`API Error fetching item ${itemId}:`, error);
    return NextResponse.json({ message: 'Failed to fetch item', error: error.message }, { status: 500 });
  }
}

// PUT (update) an existing item
export async function PUT(request: NextRequest, { params }: { params: { itemId: string } }) {
  const { itemId } = params;
  try {
    const body = await request.json();
    const validation = itemFormSchema.partial().safeParse(body); 

    if (!validation.success) {
      return NextResponse.json({ message: 'Invalid item data', errors: validation.error.format() }, { status: 400 });
    }

    const { name, description, category, quantity, unit, reorderPoint, location, supplier } = validation.data;
    
    let locationIdToLink: string | undefined | null = undefined; // undefined means no change, null means remove link
    if (location !== undefined) { // if location was part of the update payload
        if (location === null || location === "") { // Explicitly wanting to remove location
            locationIdToLink = null;
        } else {
            const existingLocation = await prisma.storageLocation.findUnique({
                where: { name: location },
            });
            if (existingLocation) {
                locationIdToLink = existingLocation.id;
            } else {
                console.warn(`Location name "${location}" for update not found. Location link will not be updated or will be cleared if previously set unless you create it.`);
                 // Depending on desired behavior:
                 // 1. Error: return NextResponse.json({ message: `Location "${location}" not found.` }, { status: 400 });
                 // 2. Create it: const newLoc = await prisma.storageLocation.create({ data: { name: location }}); locationIdToLink = newLoc.id;
                 // 3. Do nothing (locationIdToLink remains undefined or null, effectively clearing or not changing it)
                 locationIdToLink = null; // Example: clear if not found
            }
        }
    }

    const dataToUpdate: any = {};
    if (name !== undefined) dataToUpdate.name = name;
    if (description !== undefined) dataToUpdate.description = description;
    if (category !== undefined) dataToUpdate.category = category;
    if (quantity !== undefined) dataToUpdate.quantity = quantity;
    if (unit !== undefined) dataToUpdate.unit = unit;
    if (reorderPoint !== undefined) dataToUpdate.reorderPoint = reorderPoint;
    if (supplier !== undefined) dataToUpdate.supplier = supplier;
    if (locationIdToLink !== undefined) dataToUpdate.locationId = locationIdToLink; // handles null for disconnect

    if (Object.keys(dataToUpdate).length === 0) {
        // If no actual data fields are changing, fetch and return current item
        const currentItem = await prisma.item.findUnique({ where: { id: itemId }, include: { location: true }});
        return NextResponse.json(currentItem);
    }
    
    const updatedItem = await prisma.item.update({
      where: { id: itemId },
      data: dataToUpdate,
      include: { location: true },
    });

    return NextResponse.json(updatedItem);
  } catch (error: any) {
    console.error(`API Error updating item ${itemId}:`, error);
    if (error.code === 'P2002' && error.meta?.target?.includes('name')) {
        return NextResponse.json({ message: 'Failed to update item. An item with this name already exists.', error: error.message }, { status: 409 });
    }
    if (error.code === 'P2025') { // Record to update not found
        return NextResponse.json({ message: 'Item not found for update.', error: error.message }, { status: 404 });
    }
    return NextResponse.json({ message: 'Failed to update item', error: error.message }, { status: 500 });
  }
}

// DELETE an item
export async function DELETE(request: NextRequest, { params }: { params: { itemId: string } }) {
  const { itemId } = params;
  try {
    await prisma.item.delete({
      where: { id: itemId },
    });
    return NextResponse.json({ message: 'Item deleted successfully', id: itemId });
  } catch (error: any) {
    console.error(`API Error deleting item ${itemId}:`, error);
    if (error.code === 'P2025') { // Record to delete not found
        return NextResponse.json({ message: 'Item not found for deletion.' }, { status: 404 });
    }
    return NextResponse.json({ message: 'Failed to delete item', error: error.message }, { status: 500 });
  }
}
