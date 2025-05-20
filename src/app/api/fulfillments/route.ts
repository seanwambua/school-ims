
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { fulfillmentFormSchema } from '@/lib/schemas'; // Assuming this is the right schema
import { Prisma } from '@prisma/client';

// GET all fulfillments
export async function GET(request: NextRequest) {
  try {
    const fulfillments = await prisma.fulfillment.findMany({
      orderBy: { dateIssued: 'desc' },
      include: {
        items: { include: { inventoryItem: true } },
        staffIssuedTo: true, // Changed from issuedToStaff
        gradeIssuedTo: true, // Changed from issuedToGrade
        issuedBy: true,
        requisition: { include: { items: true } },
      },
    });
    return NextResponse.json(fulfillments);
  } catch (error: any) {
    console.error('API Error fetching fulfillments:', error);
    let errorMessage = 'Failed to fetch fulfillments';
    let statusCode = 500;

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
        errorMessage = `Database error fetching fulfillments. Code: ${error.code}.`;
        if (error.code === 'P2021' || error.code === 'P2022') { // Table or column does not exist
            errorMessage = `Database schema error: One or more tables required for fulfillments might be missing. Ensure migrations are run. Details: ${error.message}`;
        }
        console.error('Prisma KnownRequestError in GET /api/fulfillments:', error);
    } else if (error instanceof Prisma.PrismaClientInitializationError) {
        errorMessage = `Database connection failed. Cannot fetch fulfillments. Details: ${error.message}`;
        statusCode = 503;
        console.error('Prisma ClientInitializationError in GET /api/fulfillments:', error);
    } else {
        console.error('Non-Prisma error in GET /api/fulfillments:', error);
    }
    return NextResponse.json({ message: errorMessage, detail: error.message }, { status: statusCode });
  }
}

// POST a new fulfillment
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      items,
      issuedToType, // This will be "Staff" or "Grade"
      recipientId,  // This is the ID for either Staff or Grade
      issuedById, 
      type,
      requisitionId,
      notes,
      dateIssued,
      userId, 
    } = body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ message: 'Fulfillment must include at least one item.' }, { status: 400 });
    }
    if (!issuedToType || !recipientId) {
      return NextResponse.json({ message: 'Valid recipient type and ID are required.' }, { status: 400 });
    }
    if (!issuedById) {
        return NextResponse.json({ message: 'Issued By ID is required.' }, { status: 400 });
    }

    const newFulfillment = await prisma.$transaction(async (tx) => {
      const createdFulfillment = await tx.fulfillment.create({
        data: {
          issuedToType,
          issuedToStaffId: issuedToType === 'Staff' ? recipientId : null,
          issuedToGradeId: issuedToType === 'Grade' ? recipientId : null,
          issuedById,
          type,
          requisitionId: requisitionId || null,
          notes,
          dateIssued: dateIssued ? new Date(dateIssued) : new Date(),
          userId: userId || "system-api",
          items: {
            create: items.map((item: { itemId: string; itemName: string; quantityIssued: number }) => ({
              inventoryItemId: item.itemId,
              itemName: item.itemName,
              quantityIssued: item.quantityIssued,
            })),
          },
        },
        include: {
          items: { include: { inventoryItem: true } },
          staffIssuedTo: true,
          gradeIssuedTo: true,
          issuedBy: true,
        },
      });

      for (const item of items) {
        await tx.item.update({
          where: { id: item.itemId },
          data: {
            quantity: {
              decrement: item.quantityIssued,
            },
          },
        });
        const updatedItem = await tx.item.findUnique({ where: { id: item.itemId } });
        if (updatedItem && updatedItem.quantity < 0) {
          throw new Error(`Stock for item ${item.itemName} (ID: ${item.itemId}) fell below zero after fulfillment. Transaction rolled back.`);
        }
      }
      
      if (requisitionId) {
        const req = await tx.requisition.findUnique({
          where: { id: requisitionId },
          include: { items: true, fulfillments: { include: { items: true } } },
        });
        if (req) {
          let allItemsFullyFulfilled = true;
          let atLeastOneItemPartiallyFulfilled = false;

          // Consider items from the newly created fulfillment as well for status calculation
          const currentFulfillmentItems = items.map((item: any) => ({
            inventoryItemId: item.itemId,
            itemName: item.itemName,
            quantityIssued: item.quantityIssued
          }));
          const allRelevantFulfillmentItems = [...req.fulfillments.flatMap(f => f.items), ...currentFulfillmentItems];


          for (const reqItem of req.items) {
            const totalIssuedForReqItem = allRelevantFulfillmentItems
              .filter(fi => fi.inventoryItemId === reqItem.inventoryItemId || (!reqItem.inventoryItemId && fi.itemName === reqItem.itemName))
              .reduce((sum, fi) => sum + fi.quantityIssued, 0);
            
            if (totalIssuedForReqItem < reqItem.quantityRequested) {
              allItemsFullyFulfilled = false;
            }
            if (totalIssuedForReqItem > 0) {
              atLeastOneItemPartiallyFulfilled = true;
            }
          }
          
          let newStatus = req.status;
          if (allItemsFullyFulfilled) newStatus = 'Issued';
          else if (atLeastOneItemPartiallyFulfilled) newStatus = 'PartiallyIssued'; // Prisma enum value

          if (newStatus !== req.status) {
            await tx.requisition.update({
              where: { id: requisitionId },
              data: { status: newStatus, dateIssued: (newStatus === 'Issued' || newStatus === 'PartiallyIssued') ? new Date() : req.dateIssued },
            });
          }
        }
      }
      return createdFulfillment;
    });

    return NextResponse.json(newFulfillment, { status: 201 });
  } catch (error: any) {
    console.error('API Error creating fulfillment:', error);
    let errorMessage = 'Failed to create fulfillment';
    let statusCode = 500;
     if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2025') {
        errorMessage = 'Failed to create fulfillment. A related record (e.g., Item, Requester, Requisition) was not found.';
        statusCode = 400;
      } else if (error.message.includes("Stock for item") && error.message.includes("fell below zero")) {
        errorMessage = error.message;
        statusCode = 409; // Conflict
      } else {
        errorMessage = `Database error creating fulfillment. Code: ${error.code}`;
      }
      console.error('Prisma KnownRequestError in POST /api/fulfillments:', error);
    } else if (error instanceof Prisma.PrismaClientInitializationError) {
        errorMessage = `Database connection failed. Cannot create fulfillment. Details: ${error.message}`;
        statusCode = 503;
        console.error('Prisma ClientInitializationError in POST /api/fulfillments:', error);
    } else {
        console.error('Non-Prisma error in POST /api/fulfillments:', error);
    }
    return NextResponse.json({ message: errorMessage, detail: error.message }, { status: statusCode });
  }
}
