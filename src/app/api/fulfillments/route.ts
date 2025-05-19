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
        issuedToStaff: true,
        issuedToGrade: true,
        issuedBy: true,
        requisition: { include: { items: true } }, // Include requisition details if needed
      },
    });
    return NextResponse.json(fulfillments);
  } catch (error: any) {
    console.error('API Error fetching fulfillments:', error);
    return NextResponse.json({ message: 'Failed to fetch fulfillments', error: error.message }, { status: 500 });
  }
}

// POST a new fulfillment
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    // Note: The 'fulfillmentFormSchema' is used for client-side validation.
    // The backend should validate against the actual data structure it expects for Prisma.
    // For simplicity here, we're assuming the body structure matches what Prisma needs.
    // In a real app, you might parse `body` into a stricter Prisma create input type.

    const {
      items,
      issuedToType,
      issuedToStaffId,
      issuedToGradeId,
      issuedById, // This should come from authenticated user or system
      type,
      requisitionId,
      notes,
      dateIssued,
      userId, // Clerk user ID or system identifier
    } = body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ message: 'Fulfillment must include at least one item.' }, { status: 400 });
    }
    if (!issuedToType || (issuedToType === 'Staff' && !issuedToStaffId) || (issuedToType === 'Grade' && !issuedToGradeId)) {
      return NextResponse.json({ message: 'Valid recipient (Staff or Grade with ID) is required.' }, { status: 400 });
    }
    if (!issuedById) {
        return NextResponse.json({ message: 'Issued By ID is required.' }, { status: 400 });
    }


    // Transaction to create fulfillment and update inventory
    const newFulfillment = await prisma.$transaction(async (tx) => {
      const createdFulfillment = await tx.fulfillment.create({
        data: {
          issuedToType,
          issuedToStaffId: issuedToType === 'Staff' ? issuedToStaffId : null,
          issuedToGradeId: issuedToType === 'Grade' ? issuedToGradeId : null,
          issuedById,
          type,
          requisitionId: requisitionId || null,
          notes,
          dateIssued: dateIssued ? new Date(dateIssued) : new Date(),
          userId: userId || "system-api", // Fallback if no user from auth
          items: {
            create: items.map((item: { itemId: string; itemName: string; quantityIssued: number }) => ({
              inventoryItemId: item.itemId,
              itemName: item.itemName, // Store the name at the time of fulfillment
              quantityIssued: item.quantityIssued,
            })),
          },
        },
        include: {
          items: { include: { inventoryItem: true } },
          issuedToStaff: true,
          issuedToGrade: true,
          issuedBy: true,
        },
      });

      // Update inventory quantities
      for (const item of items) {
        await tx.item.update({
          where: { id: item.itemId },
          data: {
            quantity: {
              decrement: item.quantityIssued,
            },
          },
        });
        // Check if stock fell below zero after decrement
        const updatedItem = await tx.item.findUnique({ where: { id: item.itemId } });
        if (updatedItem && updatedItem.quantity < 0) {
          // This indicates an issue, possibly a race condition or incorrect initial stock.
          // Rollback transaction or log a critical error.
          throw new Error(`Stock for item ${item.itemName} (ID: ${item.itemId}) fell below zero after fulfillment. Transaction rolled back.`);
        }
      }
      
      // If linked to a requisition, update requisition status
      if (requisitionId) {
        const req = await tx.requisition.findUnique({
          where: { id: requisitionId },
          include: { items: true, fulfillments: { include: { items: true } } },
        });
        if (req) {
          let allItemsFullyFulfilled = true;
          let atLeastOneItemPartiallyFulfilled = false;

          for (const reqItem of req.items) {
            const totalIssuedForReqItem = req.fulfillments
              .flatMap(ful => ful.items)
              .filter(fi => fi.inventoryItemId === reqItem.itemId || (!reqItem.itemId && fi.itemName === reqItem.itemName))
              .reduce((sum, fi) => sum + fi.quantityIssued, 0);
            
            // Add current fulfillment items to the count as they are not yet in req.fulfillments from DB
            const justFulfilledAmount = items.find(i => i.itemId === reqItem.itemId || (!reqItem.itemId && i.itemName === reqItem.itemName))?.quantityIssued || 0;
            const finalTotalIssued = totalIssuedForReqItem + justFulfilledAmount;


            if (finalTotalIssued < reqItem.quantityRequested) {
              allItemsFullyFulfilled = false;
            }
            if (finalTotalIssued > 0) {
              atLeastOneItemPartiallyFulfilled = true;
            }
          }
          
          let newStatus = req.status;
          if (allItemsFullyFulfilled) newStatus = 'Issued';
          else if (atLeastOneItemPartiallyFulfilled) newStatus = 'Partially Issued';

          if (newStatus !== req.status) {
            await tx.requisition.update({
              where: { id: requisitionId },
              data: { status: newStatus, dateIssued: newStatus === 'Issued' ? new Date() : req.dateIssued },
            });
          }
        }
      }
      return createdFulfillment;
    });

    return NextResponse.json(newFulfillment, { status: 201 });
  } catch (error: any) {
    console.error('API Error creating fulfillment:', error);
     if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2025') {
        return NextResponse.json({ message: 'Failed to create fulfillment. A related record (e.g., Item, Requester, Requisition) was not found.', error: error.message }, { status: 400 });
      }
       if (error.message.includes("Stock for item") && error.message.includes("fell below zero")) {
        return NextResponse.json({ message: error.message, error: "InsufficientStock" }, { status: 409 }); // Conflict
      }
    }
    return NextResponse.json({ message: 'Failed to create fulfillment', error: error.message }, { status: 500 });
  }
}