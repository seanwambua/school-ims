
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { itemFormSchema } from '@/lib/schemas';
import { Prisma } from '@prisma/client';

// GET a single item by ID
export async function GET(request: NextRequest, { params }: { params: { itemId: string } }) {
  const { itemId } = params;
  try {
    const item = await prisma.item.findUnique({
      where: { id: itemId },
      include: {
        location: true,
        category: true,
        unit: true,
        supplier: true,
      },
    });
    if (!item) {
      return NextResponse.json({ message: 'Item not found' }, { status: 404 });
    }
    return NextResponse.json(item);
  } catch (error: any) {
    console.error(`API Error fetching item ${itemId}:`, error);
    return NextResponse.json({ message: 'Failed to fetch item. An unexpected error occurred.' }, { status: 500 });
  }
}

// PUT (update) an existing item
export async function PUT(request: NextRequest, { params }: { params: { itemId: string } }) {
  const { itemId } = params;
  try {
    const body = await request.json();
    const validation = itemFormSchema.partial().safeParse(body); // Use partial for updates

    if (!validation.success) {
      return NextResponse.json({ message: 'Invalid item data', errors: validation.error.format() }, { status: 400 });
    }

    const {
        name,
        description,
        quantity,
        reorderPoint,
        locationId,
        categoryId,
        unitId,
        supplierId
    } = validation.data;

    const dataToUpdate: Prisma.ItemUpdateInput = {};
    if (name !== undefined) dataToUpdate.name = name;
    if (description !== undefined) dataToUpdate.description = description;
    if (quantity !== undefined) dataToUpdate.quantity = quantity;
    if (reorderPoint !== undefined) dataToUpdate.reorderPoint = reorderPoint;
    if (locationId !== undefined) dataToUpdate.location = locationId ? { connect: { id: locationId } } : { disconnect: true };
    if (categoryId !== undefined) dataToUpdate.category = categoryId ? { connect: { id: categoryId } } : { disconnect: true }; // Assuming category is required, so only connect or error
    if (unitId !== undefined) dataToUpdate.unit = unitId ? { connect: { id: unitId } } : { disconnect: true }; // Assuming unit is required
    if (supplierId !== undefined) dataToUpdate.supplier = supplierId ? { connect: { id: supplierId } } : { disconnect: true };


    if (Object.keys(dataToUpdate).length === 0) {
        // No actual data fields to update, check if only relations are being changed
        const currentItem = await prisma.item.findUnique({ where: { id: itemId } });
        if (!currentItem) return NextResponse.json({ message: 'Item not found for update.'}, { status: 404 });
        return NextResponse.json(currentItem); // Return current item if no changes
    }

    const updatedItem = await prisma.item.update({
      where: { id: itemId },
      data: dataToUpdate,
      include: { location: true, category: true, unit: true, supplier: true },
    });

    return NextResponse.json(updatedItem);
  } catch (error: any) {
    console.error(`API Error updating item ${itemId}:`, error);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002' && error.meta?.target) {
         const target = Array.isArray(error.meta.target) ? error.meta.target.join(', ') : String(error.meta.target);
         return NextResponse.json({ message: `Failed to update item. An item with this '${target}' already exists.` }, { status: 409 });
        }
        if (error.code === 'P2025') {
            return NextResponse.json({ message: 'Item not found for update, or a related entity (Category, Unit, Supplier, Location) ID is invalid.' }, { status: 404 });
        }
    }
    return NextResponse.json({ message: 'Failed to update item. An unexpected error occurred.' }, { status: 500 });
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
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2025') { // Record to delete not found
            return NextResponse.json({ message: 'Item not found for deletion.' }, { status: 404 });
        }
        if (error.code === 'P2003') { // Foreign key constraint failed
            return NextResponse.json({ message: 'Cannot delete item. It is referenced in other records (e.g., requisitions, purchase orders, fulfillments).' }, { status: 409 });
        }
    }
    return NextResponse.json({ message: 'Failed to delete item. An unexpected error occurred.' }, { status: 500 });
  }
}
