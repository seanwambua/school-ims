
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { Prisma } from '@prisma/client';

// GET a single fulfillment by ID
export async function GET(request: NextRequest, { params }: { params: { fulfillmentId: string } }) {
  const { fulfillmentId } = params;
  try {
    const fulfillment = await prisma.fulfillment.findUnique({
      where: { id: fulfillmentId },
      include: {
        items: { include: { inventoryItem: true } },
        staffIssuedTo: true,
        gradeIssuedTo: true,
        issuedBy: true,
        requisition: { include: { items: true } },
      },
    });
    if (!fulfillment) {
      return NextResponse.json({ message: 'Fulfillment not found' }, { status: 404 });
    }
    return NextResponse.json(fulfillment);
  } catch (error: any) {
    console.error(`API Error fetching fulfillment ${fulfillmentId}:`, error);
    let errorMessage = `Failed to fetch fulfillment ${fulfillmentId}`;
    let statusCode = 500;
     if (error instanceof Prisma.PrismaClientKnownRequestError) {
        errorMessage = `Database error fetching fulfillment ${fulfillmentId}. Code: ${error.code}.`;
    } else if (error instanceof Prisma.PrismaClientInitializationError) {
        errorMessage = `Database connection failed. Cannot fetch fulfillment ${fulfillmentId}. Details: ${error.message}`;
        statusCode = 503;
    }
    return NextResponse.json({ message: errorMessage, detail: error.message }, { status: statusCode });
  }
}

// DELETE a fulfillment
export async function DELETE(request: NextRequest, { params }: { params: { fulfillmentId: string } }) {
  const { fulfillmentId } = params;
  try {
    const fulfillmentToDelete = await prisma.fulfillment.findUnique({
        where: { id: fulfillmentId },
        include: { items: true }
    });

    if (!fulfillmentToDelete) {
        return NextResponse.json({ message: 'Fulfillment not found for deletion.' }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
        for (const item of fulfillmentToDelete.items) {
            if (item.inventoryItemId) {
                await tx.item.update({
                    where: { id: item.inventoryItemId },
                    data: {
                        quantity: {
                            increment: item.quantityIssued,
                        },
                    },
                });
            } else {
                console.warn(`Fulfillment item "${item.itemName}" (ID: ${item.id}) was not linked to an inventory item. Stock not reverted.`);
            }
        }

        await tx.fulfillment.delete({
            where: { id: fulfillmentId },
        });

        if (fulfillmentToDelete.requisitionId) {
            const req = await tx.requisition.findUnique({
                where: { id: fulfillmentToDelete.requisitionId },
                include: { items: true, fulfillments: { include: { items: true } } },
            });

            if (req) {
                const remainingFulfillments = req.fulfillments.filter(f => f.id !== fulfillmentId);
                
                let allItemsFullyFulfilled = true;
                let atLeastOneItemPartiallyFulfilled = false;

                for (const reqItem of req.items) {
                    const totalIssuedForReqItem = remainingFulfillments
                        .flatMap(ful => ful.items)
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
                else newStatus = req.approvedById ? 'Approved' : 'Pending'; // Revert to Approved if it was, else Pending

                if (newStatus !== req.status) {
                    await tx.requisition.update({
                        where: { id: fulfillmentToDelete.requisitionId },
                        data: { status: newStatus, dateIssued: (newStatus === 'Issued' || newStatus === 'PartiallyIssued') ? req.dateIssued || new Date() : null },
                    });
                }
            }
        }
    });

    return NextResponse.json({ message: 'Fulfillment deleted successfully and stock reverted', id: fulfillmentId });
  } catch (error: any) {
    console.error(`API Error deleting fulfillment ${fulfillmentId}:`, error);
    let errorMessage = `Failed to delete fulfillment ${fulfillmentId}`;
    let statusCode = 500;

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2025') {
            errorMessage = `Fulfillment with ID ${fulfillmentId} not found for deletion.`;
            statusCode = 404;
        } else {
            errorMessage = `Database error deleting fulfillment ${fulfillmentId}. Code: ${error.code}.`;
        }
    } else if (error instanceof Prisma.PrismaClientInitializationError) {
        errorMessage = `Database connection failed. Cannot delete fulfillment ${fulfillmentId}. Details: ${error.message}`;
        statusCode = 503;
    }
    return NextResponse.json({ message: errorMessage, detail: error.message }, { status: statusCode });
  }
}
