
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { itemFormSchema } from '@/lib/schemas';
import { Prisma } from '@prisma/client';

// GET all items
export async function GET(request: NextRequest) {
  try {
    const items = await prisma.item.findMany({
      orderBy: { name: 'asc' },
      include: {
        category: true,
        unit: true,
        supplier: true,
        location: true,
      },
    });
    return NextResponse.json(items);
  } catch (error: any) {
    let errorMessage = 'Failed to fetch items.';
    let statusCode = 500;

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      console.error(`Prisma KnownRequestError fetching items: Code ${error.code}`, error);
      if (error.code === 'P2021' || error.code === 'P2022') { // Table or column does not exist
        errorMessage = `Database schema error: A required table or column for items might be missing. Ensure migrations are up to date.`;
        statusCode = 503; // Service Unavailable
      } else {
        errorMessage = `Database query error while fetching items.`;
      }
    } else if (error instanceof Prisma.PrismaClientInitializationError) {
      errorMessage = `Database connection failed. Cannot fetch items. Check DATABASE_URL and NeonDB/Prisma setup.`;
      console.error('Prisma ClientInitializationError fetching items:', error);
      statusCode = 503;
    } else {
      console.error('API Error fetching items (Non-Prisma):', error);
    }
    return NextResponse.json({ message: errorMessage, detail: error.message }, { status: statusCode });
  }
}

// POST a new item
export async function POST(request: NextRequest) {
  try {
    const placeholderUserId = "system-user"; // Placeholder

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
        locationId,
        categoryId,
        unitId,
        supplierId
    } = validation.data;

    if (!categoryId) return NextResponse.json({ message: 'Category ID is required.' }, { status: 400 });
    if (!unitId) return NextResponse.json({ message: 'Unit ID is required.' }, { status: 400 });

    const newItem = await prisma.item.create({
      data: {
        name,
        description,
        quantity,
        reorderPoint,
        userId: placeholderUserId,
        category: { connect: { id: categoryId } },
        unit: { connect: { id: unitId } },
        ...(supplierId && { supplier: { connect: { id: supplierId } } }),
        ...(locationId && { location: { connect: { id: locationId } } }),
      },
      include: { location: true, category: true, unit: true, supplier: true },
    });

    return NextResponse.json(newItem, { status: 201 });

  } catch (error: any) {
    console.error('API Error creating item:', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002' && error.meta?.target) {
        const target = Array.isArray(error.meta.target) ? error.meta.target.join(', ') : String(error.meta.target);
        return NextResponse.json({ message: `Cannot create item. An item with the same '${target}' already exists.` }, { status: 409 });
      } else if (error.code === 'P2025') {
        return NextResponse.json({ message: `Failed to create item. A related record (Category, Unit, Supplier, or Location) was not found.` }, { status: 400 });
      }
    }
    return NextResponse.json({ message: 'Failed to create item. An unexpected error occurred.' }, { status: 500 });
  }
}
