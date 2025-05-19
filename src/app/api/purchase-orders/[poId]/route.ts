
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { purchaseOrderFormSchema, PurchaseOrderStatus } from '@/lib/schemas';
import { Prisma } from '@prisma/client';
import { getAuth } from '@clerk/nextjs/server';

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
    const { userId: clerkId } = getAuth(request);
     if (!clerkId) {
      return NextResponse.json({ message: 'Not authenticated' }, { status: 401 });
    }
    const staffUser = await prisma.staffMember.findFirst({ where: { userId: clerkId } });
    const staffIdForAction = staffUser?.id || clerkId; // Fallback to clerkId if no staff mapping


    const body = await request.json();
    const { operation, ...data } = body;

    const existingPO = await prisma.purchaseOrder.findUnique({ where: { id: poId } });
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
        // Logic to update inventory stock would go here in a transaction
        await prisma.$transaction(async (tx) => {
            for (const item of existingPO.items || []) {
                if (item.inventoryItemId) {
                    await tx.item.update({
                        where: { id: item.inventoryItemId },
                        data: { quantity: { increment: item.quantity } }
                    });
                } else {
                    // Potentially create new item in inventory if it was a non-stock item
                    await tx.item.create({
                        data: {
                            name: item.itemName,
                            description: item.itemDescription,
                            unit: { connectOrCreate: { where: { name: item.itemUnit || "Units" }, create: { name: item.itemUnit || "Units" }}},
                            category: { connectOrCreate: { where: { name: "Default" }, create: { name: "Default" }}}, // Default or derive category
                            quantity: item.quantity,
                            reorderPoint: 10, // Default reorder point
                            userId: clerkId, // Or system user ID
                        }
                    });
                }
            }
        });
      }
      if (status === 'Cancelled' && !existingPO.dateCancelled) {
        updateData.dateCancelled = new Date();
      }
      // Reset dates if moving back to an earlier status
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
      // Only allow amendment for 'Draft' or 'Pending Approval'
      if (existingPO.status !== 'Draft' && existingPO.status !== 'Pending Approval') {
        return NextResponse.json({ message: `PO is ${existingPO.status} and cannot be amended.` }, { status: 403 });
      }

      const validation = purchaseOrderFormSchema.safeParse(data);
      if (!validation.success) {
        return NextResponse.json({ message: 'Invalid PO data for amendment', errors: validation.error.format() }, { status: 400 });
      }
      const { supplierId, notes, items } = validation.data;

      await prisma.purchaseOrderItem.deleteMany({ where: { purchaseOrderId: poId } });
      const itemsToCreate = await Promise.all(items.map(async (item) => ({
        itemName: item.itemName,
        itemDescription: item.description,
        itemUnit: item.unit,
        quantity: item.quantity,
        ...(item.itemId && { inventoryItem: { connect: { id: item.itemId } } }),
      })));

      const updatedPurchaseOrder = await prisma.purchaseOrder.update({
        where: { id: poId },
        data: {
          supplierId: supplierId || null,
          notes,
          items: { create: itemsToCreate },
          status: 'Draft', // Reset to draft on amendment, or keep Pending Approval if it was that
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
    // Typically, only Draft or Cancelled POs can be deleted. Others might need specific archiving.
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
