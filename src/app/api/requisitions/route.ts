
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
            inventoryItem: { // Ensure inventoryItem is included for each requisitionItem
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
        fulfillments: { // Include fulfillments to correctly calculate issued quantities if needed later
          include: {
            items: true,
          },
        },
      },
    });
    return NextResponse.json(requisitions);
  } catch (error: any) {
    console.error('API Error fetching requisitions:', error);
    let errorMessage = 'Failed to fetch requisitions from database.';
    let statusCode = 500;

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      errorMessage = `Database error fetching requisitions. Code: ${error.code}.`;
      if (error.code === 'P2021' || error.code === 'P2022') {
        errorMessage = `Database schema error: One or more tables required for requisitions might be missing. Ensure migrations are run. Details: ${error.message}`;
        statusCode = 503;
      }
      console.error('Prisma KnownRequestError in GET /api/requisitions:', error);
    } else if (error instanceof Prisma.PrismaClientInitializationError) {
      errorMessage = `Database connection failed. Cannot fetch requisitions. Details: ${error.message}`;
      statusCode = 503;
      console.error('Prisma ClientInitializationError in GET /api/requisitions:', error);
    } else {
      console.error('Non-Prisma error in GET /api/requisitions:', error);
    }
    return NextResponse.json({ message: errorMessage, detail: error.message }, { status: statusCode });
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

    const itemsToCreate = items.map(item => ({
      itemName: item.itemName,
      itemDescription: item.itemDescription || null,
      itemUnit: item.itemUnit || null,
      quantityRequested: item.quantityRequested,
      inventoryItemId: item.itemId || undefined,
    }));

    const newRequisition = await prisma.requisition.create({
      data: {
        requisitionNumber: `REQ-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
        requestedByType: requesterType,
        requestedByStaffId: requesterType === 'Staff' ? requesterId : null,
        requestedByGradeId: requesterType === 'Grade' ? requesterId : null,
        reason: reason || null,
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
    let errorMessage = 'Failed to create requisition.';
    let statusCode = 500;
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        errorMessage = 'Requisition number conflict or other unique field violation.';
        statusCode = 409;
      } else if (error.code === 'P2025') {
        errorMessage = `Failed to create requisition. A related record (e.g., Requester ID, Item ID) was not found. Detail: ${error.message}`;
        statusCode = 400;
      } else {
         errorMessage = `Database error creating requisition. Code: ${error.code}. Detail: ${error.message}`;
      }
      console.error('Prisma KnownRequestError in POST /api/requisitions:', error);
    } else if (error instanceof Prisma.PrismaClientInitializationError) {
        errorMessage = `Database connection failed. Cannot create requisition. Detail: ${error.message}`;
        statusCode = 503;
        console.error('Prisma ClientInitializationError in POST /api/requisitions:', error);
    } else {
        console.error('Non-Prisma error in POST /api/requisitions:', error);
    }
    return NextResponse.json({ message: errorMessage, detail: error.message }, { status: statusCode });
  }
}
