
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { purchaseOrderFormSchema } from '@/lib/schemas';
import { Prisma } from '@prisma/client';
// Removed: import { getAuth } from '@clerk/nextjs/server';

// GET all purchase orders
export async function GET(request: NextRequest) {
  try {
    const purchaseOrders = await prisma.purchaseOrder.findMany({
      orderBy: { dateGenerated: 'desc' },
      include: {
        items: {
          include: {
            inventoryItem: {
              include: { unit: true, category: true }
            }
          }
        },
        supplier: true,
        createdBy: true,
        approvedBy: true,
      },
    });
    return NextResponse.json(purchaseOrders);
  } catch (error: any) {
    console.error('API Error fetching purchase orders:', error);
    let errorMessage = 'Failed to fetch purchase orders';
    let statusCode = 500;

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      errorMessage = `Database error fetching purchase orders. Code: ${error.code}. Detail: ${error.message}`;
      if (error.code === 'P2021' || error.code === 'P2022') {
         errorMessage = `Database schema error: One or more tables required for purchase orders might be missing. Ensure migrations are run. Detail: ${error.message}`;
      }
    } else if (error instanceof Prisma.PrismaClientInitializationError) {
      errorMessage = `Database connection failed. Cannot fetch purchase orders. Detail: ${error.message}`;
      statusCode = 503;
    }
    return NextResponse.json({ message: errorMessage, detail: error.message }, { status: statusCode });
  }
}

// POST a new purchase order
export async function POST(request: NextRequest) {
  try {
    // Clerk auth removed: const { userId: clerkId } = getAuth(request);
    // if (!clerkId) {
    //   return NextResponse.json({ message: 'Not authenticated' }, { status: 401 });
    // }
    const placeholderUserId = "system-user"; // Placeholder since Clerk is removed

    // const staffUser = await prisma.staffMember.findFirst({ where: { userId: clerkId } });
    // const staffIdForAction = staffUser?.id || clerkId;
    const staffIdForAction = placeholderUserId; // Use placeholder

    const body = await request.json();
    const validation = purchaseOrderFormSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ message: 'Invalid purchase order data', errors: validation.error.format() }, { status: 400 });
    }

    const { supplierId, notes, items } = validation.data;

    const itemsToCreate = items.map(item => ({
      itemName: item.itemName,
      itemDescription: item.description,
      itemUnit: item.unit,
      quantity: item.quantity,
      inventoryItemId: item.itemId || undefined,
    }));

    const newPurchaseOrder = await prisma.purchaseOrder.create({
      data: {
        poNumber: `PO-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
        supplierId: supplierId || null,
        notes,
        status: 'Draft',
        createdById: staffIdForAction, // Use placeholder or a default system staff ID
        userId: placeholderUserId, // Use placeholder
        items: {
          create: itemsToCreate,
        },
      },
      include: {
        items: { include: { inventoryItem: true } },
        supplier: true,
        createdBy: true,
      },
    });

    return NextResponse.json(newPurchaseOrder, { status: 201 });
  } catch (error: any) {
    console.error('API Error creating purchase order:', error);
    let errorMessage = 'Failed to create purchase order';
    let statusCode = 500;
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        errorMessage = 'Purchase order number conflict or other unique field violation.';
        statusCode = 409;
      } else if (error.code === 'P2025') {
        errorMessage = `Failed to create PO. A related record (e.g., Supplier, Item, Staff creator) was not found. Detail: ${error.message}`;
        statusCode = 400;
      } else {
         errorMessage = `Database error creating PO. Code: ${error.code}. Detail: ${error.message}`;
      }
    } else if (error instanceof Prisma.PrismaClientInitializationError) {
        errorMessage = `Database connection failed. Cannot create PO. Detail: ${error.message}`;
        statusCode = 503;
    }
    return NextResponse.json({ message: errorMessage, detail: error.message }, { status: statusCode });
  }
}
