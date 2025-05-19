
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { requisitionFormSchema } from '@/lib/schemas';
import { Prisma } from '@prisma/client';

// GET all requisitions
export async function GET(request: NextRequest) {
  try {
    const requisitions = await prisma.requisition.findMany({
      orderBy: { dateRequested: 'desc' },
      include: {
        items: {
          include: {
            inventoryItem: { // Include full inventory item details if linked
              include: {
                category: true,
                unit: true,
                supplier: true,
                location: true,
              }
            }
          }
        },
        requestedByStaff: true,
        requestedByGrade: true,
        approvedBy: true,
      },
    });
    return NextResponse.json(requisitions);
  } catch (error: any) {
    console.error('API Error fetching requisitions:', error);
    return NextResponse.json({ message: 'Failed to fetch requisitions', error: error.message }, { status: 500 });
  }
}

// POST a new requisition
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = requisitionFormSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ message: 'Invalid requisition data', errors: validation.error.format() }, { status: 400 });
    }

    const { requesterType, requesterId, reason, items } = validation.data;
    // TODO: Get actual current user ID from auth
    const currentUserId = "system-placeholder-user"; // Replace with actual authenticated user ID

    // Prepare items for creation
    const itemsToCreate = await Promise.all(items.map(async (item) => {
      let inventoryItemData: Prisma.RequisitionItemCreateinventoryItemInput | undefined = undefined;
      if (item.itemId) {
        // Link to existing inventory item
        inventoryItemData = { connect: { id: item.itemId } };
      } else {
        // If no itemId, it's a new item description, but we don't create an inventory item here automatically.
        // The itemName, itemDescription, itemUnit will be stored directly on the RequisitionItem.
        // Optionally, you could add logic here to find or create an inventory item based on name if desired.
      }

      return {
        itemName: item.itemName,
        itemDescription: item.itemDescription,
        itemUnit: item.itemUnit,
        quantityRequested: item.quantityRequested,
        inventoryItem: inventoryItemData,
      };
    }));

    const newRequisition = await prisma.requisition.create({
      data: {
        requisitionNumber: `REQ-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
        requestedByType: requesterType,
        ...(requesterType === 'Staff' && { requestedByStaffId: requesterId }),
        ...(requesterType === 'Grade' && { requestedByGradeId: requesterId }),
        reason,
        status: 'Pending',
        items: {
          create: itemsToCreate,
        },
        userId: currentUserId, // Assuming a userId field for who created it
      },
      include: {
        items: { include: { inventoryItem: true } },
        requestedByStaff: true,
        requestedByGrade: true,
      },
    });

    return NextResponse.json(newRequisition, { status: 201 });
  } catch (error: any) {
    console.error('API Error creating requisition:', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') { // Unique constraint violation
        return NextResponse.json({ message: 'Requisition number conflict or other unique field violation.', error: error.message }, { status: 409 });
      }
      if (error.code === 'P2025') { // Related record not found
        return NextResponse.json({ message: 'Failed to create requisition. A related record (e.g., Requester ID, Item ID) was not found.', error: error.message }, { status: 400 });
      }
    }
    return NextResponse.json({ message: 'Failed to create requisition', error: error.message }, { status: 500 });
  }
}
