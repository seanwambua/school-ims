
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { requisitionFormSchema } from '@/lib/schemas';
import { Prisma } from '@prisma/client';
// Removed: import { getAuth } from '@clerk/nextjs/server';

// GET all requisitions
export async function GET(request: NextRequest) {
  try {
    // Clerk auth removed
    const requisitions = await prisma.requisition.findMany({
      orderBy: { dateRequested: 'desc' },
      include: {
        items: {
          include: {
            inventoryItem: {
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
    const placeholderUserId = "system-user"; // Placeholder since Clerk is removed

    const itemsToCreate = items.map(item => ({ // Removed await Promise.all as map content is synchronous
      itemName: item.itemName,
      itemDescription: item.itemDescription,
      itemUnit: item.itemUnit,
      quantityRequested: item.quantityRequested,
      inventoryItemId: item.itemId || undefined,
    }));

    const newRequisition = await prisma.requisition.create({
      data: {
        requisitionNumber: `REQ-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
        requestedByType: requesterType,
        requestedByStaffId: requesterType === 'Staff' ? requesterId : null,
        requestedByGradeId: requesterType === 'Grade' ? requesterId : null,
        reason,
        status: 'Pending',
        items: {
          create: itemsToCreate,
        },
        userId: placeholderUserId,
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
      if (error.code === 'P2002') {
        return NextResponse.json({ message: 'Requisition number conflict or other unique field violation.', error: error.message }, { status: 409 });
      }
      if (error.code === 'P2025') {
        return NextResponse.json({ message: 'Failed to create requisition. A related record (e.g., Requester ID, Item ID) was not found.', error: error.message }, { status: 400 });
      }
    }
    return NextResponse.json({ message: 'Failed to create requisition. Details: ' + error.message }, { status: 500 });
  }
}
