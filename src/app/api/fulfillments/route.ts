
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { fulfillmentFormSchema } from '@/lib/schemas';
import { Prisma } from '@prisma/client';
import type { Fulfillment as PrismaFulfillmentType, FulfillmentItem as PrismaFulfillmentItemType, StaffMember as PrismaStaffMemberType, Grade as PrismaGradeType, Requisition as PrismaRequisitionType, Item as PrismaItemType } from '@prisma/client';


// GET all fulfillments
export async function GET(request: NextRequest) {
  try {
    const fulfillments = await prisma.fulfillment.findMany({
      orderBy: { dateIssued: 'desc' },
      include: {
        items: {
          include: {
            inventoryItem: { // Correctly include relations for inventoryItem
              include: {
                category: true,
                unit: true,
                supplier: true,
                location: true,
              },
            },
          },
        },
        staffIssuedTo: true,
        gradeIssuedTo: true,
        issuedBy: true,
        requisition: {
          include: {
            items: {
              include: {
                inventoryItem: true,
              },
            },
            requestedByStaff: true,
            requestedByGrade: true,
            approvedBy: true,
          },
        },
      },
    });
    return NextResponse.json(fulfillments);
  } catch (error: any) {
    console.error('API Error fetching fulfillments:', error);
    let errorMessage = 'Failed to fetch fulfillments from database.';
    let statusCode = 500;

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      errorMessage = `Database query error fetching fulfillments. Code: ${error.code}.`;
      if (error.code === 'P2021' || error.code === 'P2022') {
        errorMessage = `Database schema error: One or more tables required for fulfillments might be missing. Ensure migrations are run. Details: ${error.message}`;
        statusCode = 503;
      }
      console.error('Prisma KnownRequestError in GET /api/fulfillments:', error);
    } else if (error instanceof Prisma.PrismaClientInitializationError) {
      errorMessage = `Database connection failed. Cannot fetch fulfillments. Ensure your DATABASE_URL is correct, your NeonDB instance is running, and your IP is whitelisted. Details: ${error.message}`;
      statusCode = 503;
      console.error('Prisma ClientInitializationError in GET /api/fulfillments:', error.message, error.errorCode ? `Error Code: ${error.errorCode}`: '');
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
    // Using a placeholder user ID as Clerk is removed
    const placeholderUserId = "system-user";

    const {
      items,
      issuedToType,
      recipientId,
      type,
      requisitionId,
      notes,
      dateIssued,
    } = body;


    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ message: 'Fulfillment must include at least one item.' }, { status: 400 });
    }
    if (!issuedToType || !recipientId) {
      return NextResponse.json({ message: 'Valid recipient type and ID are required.' }, { status: 400 });
    }
    // In a real app, issuedById would come from the authenticated user session
    const issuedById = placeholderUserId;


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
          userId: placeholderUserId,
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
        const stockItem = await tx.item.findUnique({ where: { id: item.itemId } });
        if (!stockItem) {
            throw new Error(`Inventory item with ID ${item.itemId} not found during transaction.`);
        }
        if (stockItem.quantity < item.quantityIssued) {
          throw new Error(`Insufficient stock for item ${item.itemName} (ID: ${item.itemId}). Available: ${stockItem.quantity}, Requested: ${item.quantityIssued}. Transaction rolled back.`);
        }
        await tx.item.update({
          where: { id: item.itemId },
          data: {
            quantity: {
              decrement: item.quantityIssued,
            },
          },
        });
      }

      if (requisitionId) {
        const req = await tx.requisition.findUnique({
          where: { id: requisitionId },
          include: { items: true, fulfillments: { include: { items: true } } },
        });
        if (req) {
          let allItemsFullyFulfilled = true;
          let atLeastOneItemPartiallyFulfilled = false;

          const currentFulfillmentItemsForStatus = items.map((item: any) => ({
            inventoryItemId: item.itemId,
            itemName: item.itemName,
            quantityIssued: item.quantityIssued
          }));

          const allRelevantFulfillmentItems = [...req.fulfillments.flatMap(f => f.items), ...currentFulfillmentItemsForStatus];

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
          else if (atLeastOneItemPartiallyFulfilled) newStatus = 'PartiallyIssued';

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
      } else if (error.message.includes("Insufficient stock") || (error.message.includes("fell below zero")) ) {
        errorMessage = error.message; // Use the specific error from the transaction
        statusCode = 409; // Conflict
      } else {
        errorMessage = `Database error creating fulfillment. Code: ${error.code}`;
      }
      console.error('Prisma KnownRequestError in POST /api/fulfillments:', error);
    } else if (error instanceof Prisma.PrismaClientInitializationError) {
        errorMessage = `Database connection failed. Cannot create fulfillment. Details: ${error.message}`;
        statusCode = 503;
        console.error('Prisma ClientInitializationError in POST /api/fulfillments:', error.message, error.errorCode ? `Error Code: ${error.errorCode}`: '');
    } else {
        console.error('Non-Prisma error in POST /api/fulfillments:', error);
    }
    return NextResponse.json({ message: errorMessage, detail: error.message }, { status: statusCode });
  }
}
    
    