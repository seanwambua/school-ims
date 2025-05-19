
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { itemFormSchema } from '@/lib/schemas';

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
    
    const dataToUpdate: any = {};
    if (name !== undefined) dataToUpdate.name = name;
    if (description !== undefined) dataToUpdate.description = description;
    if (quantity !== undefined) dataToUpdate.quantity = quantity;
    if (reorderPoint !== undefined) dataToUpdate.reorderPoint = reorderPoint;
    
    // Handle relational updates
    if (locationId !== undefined) {
        dataToUpdate.location = locationId ? { connect: { id: locationId } } : { disconnect: true };
    }
    if (categoryId !== undefined) {
        if (!categoryId) return NextResponse.json({ message: 'Category ID cannot be empty if provided for update.' }, { status: 400 });
        dataToUpdate.category = { connect: { id: categoryId } };
    }
    if (unitId !== undefined) {
        if (!unitId) return NextResponse.json({ message: 'Unit ID cannot be empty if provided for update.' }, { status: 400 });
        dataToUpdate.unit = { connect: { id: unitId } };
    }
    if (supplierId !== undefined) {
        dataToUpdate.supplier = supplierId ? { connect: { id: supplierId } } : { disconnect: true };
    }

    if (Object.keys(dataToUpdate).length === 0 && !locationId && !categoryId && !unitId && !supplierId) {
        const currentItem = await prisma.item.findUnique({ where: { id: itemId }, include: { location: true, category: true, unit: true, supplier: true }});
        return NextResponse.json(currentItem);
    }
    
    const updatedItem = await prisma.item.update({
      where: { id: itemId },
      data: dataToUpdate,
      include: { location: true, category: true, unit: true, supplier: true },
    });

    return NextResponse.json(updatedItem);
  } catch (error: any) {
    console.error(`API Error updating item ${itemId}:`, error);
    if (error.code === 'P2002' && error.meta?.target?.includes('name')) {
        return NextResponse.json({ message: 'Failed to update item. An item with this name already exists.', error: error.message }, { status: 409 });
    }
    if (error.code === 'P2025') { 
        return NextResponse.json({ message: 'Item not found for update, or a related entity (Category, Unit, Supplier, Location) ID is invalid.', error: error.message }, { status: 404 });
    }
    return NextResponse.json({ message: 'Failed to update item', error: error.message }, { status: 500 });
  }
}

// DELETE an item
export async function DELETE(request: NextRequest, { params }: { params: { itemId: string } }) {
  const { itemId } = params;
  try {
    // Consider implications: what if item is part of requisitions, POs, fulfillments?
    // Prisma schema onDelete rules will handle this (e.g., Cascade, Restrict, SetNull)
    await prisma.item.delete({
      where: { id: itemId },
    });
    return NextResponse.json({ message: 'Item deleted successfully', id: itemId });
  } catch (error: any) {
    console.error(`API Error deleting item ${itemId}:`, error);
    if (error.code === 'P2025') { 
        return NextResponse.json({ message: 'Item not found for deletion.' }, { status: 404 });
    }
    if (error.code === 'P2003') { // Foreign key constraint failed
        return NextResponse.json({ message: 'Cannot delete item. It is referenced in other records (e.g., requisitions, purchase orders, fulfillments).', error: error.message }, { status: 409 });
    }
    return NextResponse.json({ message: 'Failed to delete item', error: error.message }, { status: 500 });
  }
}

    