
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { purchaseOrderFormSchema } from '@/lib/schemas';
import { Prisma } from '@prisma/client';
import { getAuth } from '@clerk/nextjs/server'; // If using Clerk for user ID

// GET all purchase orders
export async function GET(request: NextRequest) {
  try {
    const purchaseOrders = await prisma.purchaseOrder.findMany({
      orderBy: { dateGenerated: 'desc' },
      include: {
        items: { include: { inventoryItem: true } },
        supplier: true,
        createdBy: true, // Assuming you want createdBy staff details
        approvedBy: true, // Assuming you want approvedBy staff details
      },
    });
    return NextResponse.json(purchaseOrders);
  } catch (error: any) {
    console.error('API Error fetching purchase orders:', error);
    return NextResponse.json({ message: 'Failed to fetch purchase orders', error: error.message }, { status: 500 });
  }
}

// POST a new purchase order
export async function POST(request: NextRequest) {
  try {
    const { userId: clerkId } = getAuth(request);
    if (!clerkId) {
      return NextResponse.json({ message: 'Not authenticated' }, { status: 401 });
    }
    // Find StaffMember ID based on Clerk ID if you have a mapping
    // For now, using clerkId directly or a placeholder if no StaffMember link
    const staffUser = await prisma.staffMember.findFirst({ where: { userId: clerkId } });
    const staffIdForAction = staffUser?.id || clerkId; // Fallback to clerkId if no staff mapping

    const body = await request.json();
    const validation = purchaseOrderFormSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ message: 'Invalid purchase order data', errors: validation.error.format() }, { status: 400 });
    }

    const { supplierId, notes, items } = validation.data;

    const itemsToCreate = await Promise.all(items.map(async (item) => {
      let inventoryItemData: Prisma.PurchaseOrderItemCreateinventoryItemInput | undefined = undefined;
      if (item.itemId) {
        inventoryItemData = { connect: { id: item.itemId } };
      }
      return {
        itemName: item.itemName,
        itemDescription: item.description,
        itemUnit: item.unit,
        quantity: item.quantity,
        inventoryItem: inventoryItemData,
      };
    }));

    const newPurchaseOrder = await prisma.purchaseOrder.create({
      data: {
        poNumber: `PO-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
        supplierId: supplierId || null,
        notes,
        status: 'Draft', // Default status
        createdById: staffIdForAction, // Link to the staff member who created it
        userId: clerkId, // Store Clerk User ID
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
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        return NextResponse.json({ message: 'Purchase order number conflict or other unique field violation.', error: error.message }, { status: 409 });
      }
      if (error.code === 'P2025') { // Related record not found
        return NextResponse.json({ message: 'Failed to create PO. A related record (e.g., Supplier, Item) was not found.', error: error.message }, { status: 400 });
      }
    }
    return NextResponse.json({ message: 'Failed to create purchase order', error: error.message }, { status: 500 });
  }
}
