
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { itemFormSchema } from '@/lib/schemas';
import type { Item } from '@prisma/client';

// GET all items
export async function GET(request: NextRequest) {
  try {
    const items = await prisma.item.findMany({
      orderBy: { name: 'asc' },
      include: { 
        location: true,
        category: true,
        unit: true,
        supplier: true,
      },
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

    const { 
        name, 
        description, 
        quantity, 
        reorderPoint, 
        locationId, // Expecting ID from frontend now for relations
        categoryId, 
        unitId, 
        supplierId 
    } = validation.data;

    // Basic check if IDs are provided for relational fields
    // In a real app, you might want more sophisticated logic to create these if they don't exist,
    // or ensure the frontend only sends valid IDs selected from a list.
    if (!categoryId) return NextResponse.json({ message: 'Category ID is required.' }, { status: 400 });
    if (!unitId) return NextResponse.json({ message: 'Unit ID is required.' }, { status: 400 });
    // locationId and supplierId are optional

    const newItem = await prisma.item.create({
      data: {
        name,
        description,
        quantity,
        reorderPoint,
        location: locationId ? { connect: { id: locationId } } : undefined,
        category: { connect: { id: categoryId } },
        unit: { connect: { id: unitId } },
        supplier: supplierId ? { connect: { id: supplierId } } : undefined,
        // userId: "user_placeholder", // TODO: Integrate actual user ID from auth
      },
      include: { location: true, category: true, unit: true, supplier: true },
    });
    
    return NextResponse.json(newItem, { status: 201 });

  } catch (error: any) {
    console.error('API Error creating item:', error);
    if (error.code === 'P2002' && error.meta?.target?.includes('name')) {
        return NextResponse.json({ message: 'Failed to create item. An item with this name already exists.', error: error.message }, { status: 409 });
    }
    if (error.code === 'P2025') { // Foreign key constraint failed (e.g. categoryId not found)
        return NextResponse.json({ message: 'Failed to create item. Related entity (e.g., Category, Unit) not found.', error: error.message }, { status: 400 });
    }
    return NextResponse.json({ message: 'Failed to create item', error: error.message }, { status: 500 });
  }
}

    