
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { purchaseOrderFormSchema, PurchaseOrderStatus } from '@/lib/schemas';
import { Prisma } from '@prisma/client';
// Removed: import { getAuth } from '@clerk/nextjs/server';

// GET a single purchase order by ID
export async function GET(request: NextRequest, { params }: { params: { poId: string } }) {
  const { poId } = params;
  try {
    const purchaseOrder = await prisma.purchaseOrder.findUnique({
      where: { id: poId },
      include: {
        items: { include: { inventoryItem: true } },
        supplier: true,
        createdBy: true,
        approvedBy: true,
      },
    });
    if (!purchaseOrder) {
      return NextResponse.json({ message: 'Purchase Order not found' }, { status: 404 });
    }
    return NextResponse.json(purchaseOrder);
  } catch (error: any) {
    console.error(`API Error fetching PO ${poId}:`, error);
    return NextResponse.json({ message: 'Failed to fetch purchase order', error: error.message }, { status: 500 });
  }
}

// PUT (update) an existing purchase order
export async function PUT(request: NextRequest, { params }: { params: { poId: string } }) {
  const { poId } = params;
  try {
    // Clerk auth removed: const { userId: clerkId } = getAuth(request);
    //  if (!clerkId) {
    //   return NextResponse.json({ message: 'Not authenticated' }, { status: 401 });
    // }
    // const staffUser = await prisma.staffMember.findFirst({ where: { userId: clerkId } });
    // const staffIdForAction = staffUser?.id || clerkId;
    const staffIdForAction = "system-user"; // Placeholder since Clerk is removed


    const body = await request.json();
    const { operation, ...data } = body;

    const existingPO = await prisma.purchaseOrder.findUnique({ where: { id: poId }, include: { items: true } }); // Include items for stock update
    if (!existingPO) return NextResponse.json({ message: 'Purchase Order not found for update.' }, { status: 404 });

    if (operation === 'status_update') {
      const { status } = data as { status: PurchaseOrderStatus };
      if (!status || !Object.values(PurchaseOrderStatus).includes(status)) {
        return NextResponse.json({ message: 'Invalid status provided for update.' }, { status: 400 });
      }

      const updateData: Prisma.PurchaseOrderUpdateInput = { status };
      if (status === 'Approved' && !existingPO.dateApproved) {
        updateData.dateApproved = new Date();
        updateData.approvedById = staffIdForAction;
      }
      if (status === 'Ordered' && existingPO.status === 'Approved' && !existingPO.dateOrdered) {
        updateData.dateOrdered = new Date();
      }
      if (status === 'Received' && existingPO.status === 'Ordered' && !existingPO.dateReceived) {
        updateData.dateReceived = new Date();
        await prisma.$transaction(async (tx) => {
            for (const item of existingPO.items || []) {
                if (item.inventoryItemId) {
                    await tx.item.update({
                        where: { id: item.inventoryItemId },
                        data: { quantity: { increment: item.quantity } }
                    });
                } else {
                     // If item wasn't linked, create it or log. For now, just log.
                    console.warn(`PO item "${item.itemName}" was not linked to inventory. Stock not updated for this item upon PO receipt.`);
                }
            }
        });
      }
      if (status === 'Cancelled' && !existingPO.dateCancelled) {
        updateData.dateCancelled = new Date();
      }
      if (status === 'Draft' || status === 'Pending Approval') {
          updateData.dateApproved = null;
          updateData.approvedById = null;
          updateData.dateOrdered = null;
          updateData.dateReceived = null;
          updateData.dateCancelled = null;
      }


      const updatedPurchaseOrder = await prisma.purchaseOrder.update({
        where: { id: poId },
        data: updateData,
        include: { items: { include: { inventoryItem: true } }, supplier: true, createdBy: true, approvedBy: true },
      });
      return NextResponse.json(updatedPurchaseOrder);

    } else if (operation === 'amend') {
      if (existingPO.status !== 'Draft' && existingPO.status !== 'Pending Approval') {
        return NextResponse.json({ message: `PO is ${existingPO.status} and cannot be amended.` }, { status: 403 });
      }

      const validation = purchaseOrderFormSchema.safeParse(data);
      if (!validation.success) {
        return NextResponse.json({ message: 'Invalid PO data for amendment', errors: validation.error.format() }, { status: 400 });
      }
      const { supplierId, notes, items } = validation.data;

      await prisma.purchaseOrderItem.deleteMany({ where: { purchaseOrderId: poId } });
      const itemsToCreate = items.map(item => ({ // No need for await Promise.all if not doing async inside map
        itemName: item.itemName,
        itemDescription: item.description,
        itemUnit: item.unit,
        quantity: item.quantity,
        inventoryItemId: item.itemId || undefined,
      }));

      const updatedPurchaseOrder = await prisma.purchaseOrder.update({
        where: { id: poId },
        data: {
          supplierId: supplierId || null,
          notes,
          items: { create: itemsToCreate },
          status: 'Draft',
        },
        include: { items: { include: { inventoryItem: true } }, supplier: true, createdBy: true, approvedBy: true },
      });
      return NextResponse.json(updatedPurchaseOrder);
    } else {
      return NextResponse.json({ message: 'Invalid operation type for PUT request.' }, { status: 400 });
    }

  } catch (error: any) {
    console.error(`API Error updating PO ${poId}:`, error);
     if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2025') {
            return NextResponse.json({ message: 'Purchase Order or related entity not found.', error: error.message }, { status: 404 });
        }
    }
    return NextResponse.json({ message: 'Failed to update purchase order', error: error.message }, { status: 500 });
  }
}

// DELETE a purchase order
export async function DELETE(request: NextRequest, { params }: { params: { poId: string } }) {
  const { poId } = params;
  try {
    const po = await prisma.purchaseOrder.findUnique({ where: { id: poId } });
    if (!po) {
      return NextResponse.json({ message: 'Purchase Order not found for deletion.' }, { status: 404 });
    }
    if (po.status !== 'Draft' && po.status !== 'Cancelled') {
      return NextResponse.json({ message: `Cannot delete Purchase Order. Status is ${po.status}. Only Draft or Cancelled POs can be deleted.` }, { status: 409 });
    }

    await prisma.purchaseOrder.delete({
      where: { id: poId },
    });
    return NextResponse.json({ message: 'Purchase Order deleted successfully', id: poId });
  } catch (error: any) {
    console.error(`API Error deleting PO ${poId}:`, error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return NextResponse.json({ message: 'Purchase Order not found for deletion.' }, { status: 404 });
    }
    return NextResponse.json({ message: 'Failed to delete purchase order', error: error.message }, { status: 500 });
  }
}
