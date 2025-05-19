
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
        issuedToStaff: true,
        issuedToGrade: true,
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
    return NextResponse.json({ message: 'Failed to fetch fulfillment', error: error.message }, { status: 500 });
  }
}

// DELETE a fulfillment (Note: This might need to revert stock changes, which can be complex)
export async function DELETE(request: NextRequest, { params }: { params: { fulfillmentId: string } }) {
  const { fulfillmentId } = params;
  try {
    // IMPORTANT: Deleting a fulfillment SHOULD ideally revert stock quantities.
    // This requires a transaction to ensure atomicity.
    // For simplicity, this example just deletes the fulfillment record.
    // In a real application, you'd fetch the fulfillment, then for each item,
    // increment the stock back in the Item table, then delete the fulfillment, all in a transaction.
    // This simple delete can lead to data inconsistency if stock is not reverted.

    const fulfillmentToDelete = await prisma.fulfillment.findUnique({
        where: { id: fulfillmentId },
        include: { items: true }
    });

    if (!fulfillmentToDelete) {
        return NextResponse.json({ message: 'Fulfillment not found for deletion.' }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
        // Revert stock quantities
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
                // Handle items that were not linked to inventory (e.g., by name only) if necessary
                // This might involve logging or other specific business logic
                console.warn(`Fulfillment item "${item.itemName}" (ID: ${item.id}) was not linked to an inventory item. Stock not reverted.`);
            }
        }

        // Delete the fulfillment record
        await tx.fulfillment.delete({
            where: { id: fulfillmentId },
        });

        // Optionally, re-evaluate requisition status if this fulfillment was linked to one
        if (fulfillmentToDelete.requisitionId) {
            const req = await tx.requisition.findUnique({
                where: { id: fulfillmentToDelete.requisitionId },
                include: { items: true, fulfillments: { include: { items: true } } },
            });

            if (req) {
                // Filter out the fulfillment being deleted before re-calculating
                const remainingFulfillments = req.fulfillments.filter(f => f.id !== fulfillmentId);
                
                let allItemsFullyFulfilled = true;
                let atLeastOneItemPartiallyFulfilled = false;

                for (const reqItem of req.items) {
                    const totalIssuedForReqItem = remainingFulfillments
                        .flatMap(ful => ful.items)
                        .filter(fi => fi.inventoryItemId === reqItem.itemId || (!reqItem.itemId && fi.itemName === reqItem.itemName))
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
                else if (atLeastOneItemPartiallyFulfilled) newStatus = 'Partially Issued';
                else newStatus = 'Approved'; // Or 'Pending' if no fulfillment was ever made and it should revert further

                if (newStatus !== req.status) {
                    await tx.requisition.update({
                        where: { id: fulfillmentToDelete.requisitionId },
                        data: { status: newStatus, dateIssued: (newStatus === 'Issued' || newStatus === 'Partially Issued') ? req.dateIssued || new Date() : null },
                    });
                }
            }
        }
    });


    return NextResponse.json({ message: 'Fulfillment deleted successfully and stock reverted', id: fulfillmentId });
  } catch (error: any)
