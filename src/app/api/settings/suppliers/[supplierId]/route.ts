
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { supplierFormSchema } from '@/lib/schemas'; 
import { Prisma } from '@prisma/client';

// GET a single supplier by ID
export async function GET(request: NextRequest, { params }: { params: { supplierId: string } }) {
  const { supplierId } = params;
  try {
    const supplier = await prisma.supplier.findUnique({
      where: { id: supplierId },
    });
    if (!supplier) {
      return NextResponse.json({ message: 'Supplier not found' }, { status: 404 });
    }
    return NextResponse.json(supplier);
  } catch (error: any) {
    console.error(`API Error fetching supplier ${supplierId}:`, error);
    return NextResponse.json({ message: 'Failed to fetch supplier. An unexpected error occurred.' }, { status: 500 });
  }
}

// PUT (update) an existing supplier
export async function PUT(request: NextRequest, { params }: { params: { supplierId: string } }) {
  const { supplierId } = params;
  try {
    const body = await request.json();
    const validation = supplierFormSchema.partial().safeParse(body); 

    if (!validation.success) {
      return NextResponse.json({ message: 'Invalid supplier data', errors: validation.error.format() }, { status: 400 });
    }
    const { name, contactName, contactEmail, contactPhone } = validation.data;

    const dataToUpdate: Prisma.SupplierUpdateInput = {};
    if (name !== undefined) dataToUpdate.name = name;
    if (contactName !== undefined) dataToUpdate.contactName = contactName;
    if (contactEmail !== undefined) dataToUpdate.contactEmail = contactEmail;
    if (contactPhone !== undefined) dataToUpdate.contactPhone = contactPhone;
    
    if (Object.keys(dataToUpdate).length === 0) {
        const currentSupplier = await prisma.supplier.findUnique({ where: { id: supplierId }});
        if (!currentSupplier) return NextResponse.json({ message: 'Supplier not found for update.' }, { status: 404 });
        return NextResponse.json(currentSupplier);
    }
    
    const updatedSupplier = await prisma.supplier.update({
      where: { id: supplierId },
      data: dataToUpdate,
    });
    return NextResponse.json(updatedSupplier);
  } catch (error: any) {
    console.error(`API Error updating supplier ${supplierId}:`, error);
     if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002' && error.meta?.target?.includes('name')) {
            return NextResponse.json({ message: 'Supplier name already exists.' }, { status: 409 });
        }
        if (error.code === 'P2025') { // Record to update not found
            return NextResponse.json({ message: 'Supplier not found for update.' }, { status: 404 });
        }
    }
    return NextResponse.json({ message: 'Failed to update supplier. An unexpected error occurred.' }, { status: 500 });
  }
}

// DELETE a supplier
export async function DELETE(request: NextRequest, { params }: { params: { supplierId: string } }) {
  const { supplierId } = params;
  try {
    const itemsUsingSupplier = await prisma.item.count({
      where: { supplierId: supplierId },
    });
    const poUsingSupplier = await prisma.purchaseOrder.count({
        where: { supplierId: supplierId }
    });

    if (itemsUsingSupplier > 0 || poUsingSupplier > 0) {
      let message = "Cannot delete supplier. It is currently assigned to ";
      if (itemsUsingSupplier > 0) message += `${itemsUsingSupplier} item(s)`;
      if (itemsUsingSupplier > 0 && poUsingSupplier > 0) message += " and ";
      if (poUsingSupplier > 0) message += `${poUsingSupplier} purchase order(s)`;
      message += ". Please reassign them first.";
      return NextResponse.json({ message }, { status: 409 });
    }

    await prisma.supplier.delete({
      where: { id: supplierId },
    });
    return NextResponse.json({ message: 'Supplier deleted successfully', id: supplierId });
  } catch (error: any) {
    console.error(`API Error deleting supplier ${supplierId}:`, error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') { // Record to delete not found
        return NextResponse.json({ message: 'Supplier not found for deletion.' }, { status: 404 });
    }
    return NextResponse.json({ message: 'Failed to delete supplier. An unexpected error occurred.' }, { status: 500 });
  }
}
