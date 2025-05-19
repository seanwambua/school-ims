import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { requisitionFormSchema, RequisitionStatus } from '@/lib/schemas'; // Assuming RequisitionStatus is exported from schemas or types
import { Prisma } from '@prisma/client';

// GET a single requisition by ID
export async function GET(request: NextRequest, { params }: { params: { requisitionId: string } }) {
  const { requisitionId } = params;
  try {
    const requisition = await prisma.requisition.findUnique({
      where: { id: requisitionId },
      include: {
        items: { include: { inventoryItem: true } },
        requestedByStaff: true,
        requestedByGrade: true,
        approvedBy: true,
        // fulfillments: true, // Optionally include fulfillments if needed
      },
    });
    if (!requisition) {
      return NextResponse.json({ message: 'Requisition not found' }, { status: 404 });
    }
    return NextResponse.json(requisition);
  } catch (error: any) {
    console.error(`API Error fetching requisition ${requisitionId}:`, error);
    return NextResponse.json({ message: 'Failed to fetch requisition', error: error.message }, { status: 500 });
  }
}

// PUT (update) an existing requisition (for status changes or amendments)
export async function PUT(request: NextRequest, { params }: { params: { requisitionId: string } }) {
  const { requisitionId } = params;
  try {
    const body = await request.json();
    const { operation, ...data } = body; // operation determines if it's a status update or full amendment

    if (operation === 'status_update') {
      const { status, adminUserId } = data as { status: RequisitionStatus, adminUserId?: string };
      if (!status || !Object.values(RequisitionStatus).includes(status)) {
        return NextResponse.json({ message: 'Invalid status provided for update.' }, { status: 400 });
      }
      
      const updateData: Prisma.RequisitionUpdateInput = { status };
      const existingRequisition = await prisma.requisition.findUnique({ where: { id: requisitionId } });
      if (!existingRequisition) return NextResponse.json({ message: 'Requisition not found for status update.' }, { status: 404 });

      if (status === 'Approved' && !existingRequisition.dateApproved) {
        updateData.dateApproved = new Date();
        if (adminUserId) updateData.approvedById = adminUserId;
      }
      if ((status === 'Issued' || status === 'Partially Issued')) {
        if (!existingRequisition.dateApproved) {
            updateData.dateApproved = new Date();
            if (adminUserId && !existingRequisition.approvedById) updateData.approvedById = adminUserId;
        }
        if (!existingRequisition.dateIssued) updateData.dateIssued = new Date();
      }
      if (status === 'Rejected' || (status === 'Pending' && !existingRequisition.isAmended)) {
        updateData.dateApproved = null;
        updateData.approvedById = null;
        updateData.dateIssued = null;
      }

      const updatedRequisition = await prisma.requisition.update({
        where: { id: requisitionId },
        data: updateData,
        include: { items: { include: { inventoryItem: true } }, requestedByStaff: true, requestedByGrade: true, approvedBy: true },
      });
      return NextResponse.json(updatedRequisition);

    } else if (operation === 'amend') {
      const validation = requisitionFormSchema.safeParse(data);
      if (!validation.success) {
        return NextResponse.json({ message: 'Invalid requisition data for amendment', errors: validation.error.format() }, { status: 400 });
      }
      const { requesterType, requesterId, reason, items } = validation.data;
      const existingRequisition = await prisma.requisition.findUnique({ where: { id: requisitionId } });
      if (!existingRequisition) return NextResponse.json({ message: 'Requisition not found for amendment.' }, { status: 404 });

      // Delete old items and create new ones
      await prisma.requisitionItem.deleteMany({ where: { requisitionId } });
      const itemsToCreate = await Promise.all(items.map(async (item) => ({
        itemName: item.itemName,
        itemDescription: item.itemDescription,
        itemUnit: item.itemUnit,
        quantityRequested: item.quantityRequested,
        ...(item.itemId && { inventoryItem: { connect: { id: item.itemId } } }),
      })));

      const updatedRequisition = await prisma.requisition.update({
        where: { id: requisitionId },
        data: {
          requestedByType: requesterType,
          requestedByStaffId: requesterType === 'Staff' ? requesterId : null,
          requestedByGradeId: requesterType === 'Grade' ? requesterId : null,
          reason,
          items: { create: itemsToCreate },
          status: 'Pending', // Reset status to Pending on amendment
          isAmended: true,
          dateApproved: null,
          approvedById: null,
          dateIssued: null,
        },
        include: { items: { include: { inventoryItem: true } }, requestedByStaff: true, requestedByGrade: true, approvedBy: true },
      });
      return NextResponse.json(updatedRequisition);
    } else {
      return NextResponse.json({ message: 'Invalid operation type for PUT request.' }, { status: 400 });
    }

  } catch (error: any) {
    console.error(`API Error updating requisition ${requisitionId}:`, error);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2025') {
        return NextResponse.json({ message: 'Requisition or related entity not found for update.', error: error.message }, { status: 404 });
      }
    }
    return NextResponse.json({ message: 'Failed to update requisition', error: error.message }, { status: 500 });
  }
}

// DELETE a requisition
export async function DELETE(request: NextRequest, { params }: { params: { requisitionId: string } }) {
  const { requisitionId } = params;
  try {
    // Consider if there are any dependent records that should prevent deletion (e.g., linked fulfillments if not cascaded)
    // Prisma's onDelete: Cascade on RequisitionItem will handle item deletion.
    await prisma.requisition.delete({
      where: { id: requisitionId },
    });
    return NextResponse.json({ message: 'Requisition deleted successfully', id: requisitionId });
  } catch (error: any) {
    console.error(`API Error deleting requisition ${requisitionId}:`, error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return NextResponse.json({ message: 'Requisition not found for deletion.' }, { status: 404 });
    }
    // Check for P2003 if other related data (e.g. fulfillments not cascaded) prevents deletion
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
        return NextResponse.json({ message: 'Cannot delete requisition. It is referenced in other records (e.g., fulfillments).', error: error.message }, { status: 409 });
    }
    return NextResponse.json({ message: 'Failed to delete requisition', error: error.message }, { status: 500 });
  }
}