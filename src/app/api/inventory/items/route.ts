
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { itemFormSchema } from '@/lib/schemas';
import { Prisma } from '@prisma/client';
// Removed: import { getAuth } from '@clerk/nextjs/server';

// GET all items
export async function GET(request: NextRequest) {
  try {
    // Clerk auth removed: const { userId: clerkUserId } = getAuth(request);
    // if (!clerkUserId) {
    //   return NextResponse.json({ message: 'Not authenticated' }, { status: 401 });
    // }
    const items = await prisma.item.findMany({
      // where: { userId: clerkUserId }, // Removed user-specific filtering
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
    let errorMessage = 'Failed to fetch items';
    let statusCode = 500;
    let errorDetail = error.message;

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      errorMessage = `Database request error while fetching items. Prisma Code: ${error.code}`;
      errorDetail = error.message;
      console.error(`Prisma KnownRequestError fetching items: Code ${error.code}`, error);
      if (error.code === 'P2021' || error.code === 'P2022') {
        errorMessage = `Database schema error: A required table or column for items was not found. Please ensure your database migrations have been run successfully.`;
        statusCode = 503;
      }
    } else if (error instanceof Prisma.PrismaClientInitializationError) {
      errorMessage = `Failed to initialize database connection. Please check the database server status and connection string.`;
      errorDetail = error.message;
      console.error('Prisma ClientInitializationError fetching items:', error);
      statusCode = 503;
    } else if (error instanceof Prisma.PrismaClientRustPanicError) {
      errorMessage = `A critical error occurred in the Prisma query engine while fetching items.`;
      errorDetail = error.message;
      console.error('Prisma RustPanicError fetching items:', error);
    } else {
      console.error('API Error fetching items (Non-Prisma):', error);
    }
    return NextResponse.json({ message: errorMessage, detail: errorDetail }, { status: statusCode });
  }
}

// POST a new item
export async function POST(request: NextRequest) {
  try {
    // Clerk auth removed: const { userId: clerkUserId } = getAuth(request);
    // if (!clerkUserId) {
    //   return NextResponse.json({ message: 'Not authenticated' }, { status: 401 });
    // }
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
    let errorMessage = 'Failed to create item';
    let statusCode = 500;
    let errorDetail = error.message;

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      errorDetail = error.message;
      if (error.code === 'P2002' && error.meta?.target) {
        const target = Array.isArray(error.meta.target) ? error.meta.target.join(', ') : error.meta.target;
        errorMessage = `Cannot create item. An item with the same '${target}' already exists.`;
        statusCode = 409;
      } else if (error.code === 'P2025') {
        errorMessage = `Failed to create item. A related record (e.g., Category, Unit, Supplier, Location) was not found. Please ensure the IDs are correct.`;
        statusCode = 400;
      } else {
        errorMessage = `Database request error creating item. Prisma Code: ${error.code}`;
      }
      console.error(`Prisma KnownRequestError creating item: Code ${error.code}`, error);
    } else if (error instanceof Prisma.PrismaClientInitializationError) {
      errorMessage = `Failed to initialize database connection. Cannot create item.`;
      errorDetail = error.message;
      console.error('Prisma ClientInitializationError creating item:', error);
      statusCode = 503;
    } else {
      console.error('API Error creating item (Non-Prisma):', error);
    }
    return NextResponse.json({ message: errorMessage, detail: errorDetail }, { status: statusCode });
  }
}
