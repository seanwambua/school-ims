
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { staffFormSchema } from '@/lib/schemas';
import { Prisma } from '@prisma/client';

// GET a single staff member by ID
export async function GET(request: NextRequest, { params }: { params: { staffId: string } }) {
  const { staffId } = params;
  try {
    const staffMember = await prisma.staffMember.findUnique({
      where: { id: staffId },
    });
    if (!staffMember) {
      return NextResponse.json({ message: 'Staff member not found' }, { status: 404 });
    }
    return NextResponse.json(staffMember);
  } catch (error: any) {
    console.error(`API Error fetching staff member ${staffId}:`, error);
    return NextResponse.json({ message: 'Failed to fetch staff member', error: error.message }, { status: 500 });
  }
}

// PUT (update) an existing staff member
export async function PUT(request: NextRequest, { params }: { params: { staffId: string } }) {
  const { staffId } = params;
  try {
    const body = await request.json();
    // Use .partial() for updates, as not all fields are required
    const validation = staffFormSchema.partial().safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ message: 'Invalid staff member data', errors: validation.error.format() }, { status: 400 });
    }
    
    const dataToUpdate: Prisma.StaffMemberUpdateInput = {};
    const validatedData = validation.data;

    if (validatedData.name !== undefined) dataToUpdate.name = validatedData.name;
    if (validatedData.role !== undefined) dataToUpdate.role = validatedData.role;
    if (validatedData.department !== undefined) dataToUpdate.department = validatedData.department;
    if (validatedData.email !== undefined) dataToUpdate.email = validatedData.email;
    if (validatedData.phone !== undefined) dataToUpdate.phone = validatedData.phone;
    
    if (Object.keys(dataToUpdate).length === 0) {
        // If no fields to update, just return the current staff member
        const currentStaff = await prisma.staffMember.findUnique({ where: { id: staffId }});
        if (!currentStaff) return NextResponse.json({ message: 'Staff member not found for update.' }, { status: 404 });
        return NextResponse.json(currentStaff);
    }

    const updatedStaffMember = await prisma.staffMember.update({
      where: { id: staffId },
      data: dataToUpdate,
    });
    return NextResponse.json(updatedStaffMember);
  } catch (error: any) {
    console.error(`API Error updating staff member ${staffId}:`, error);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
            const target = error.meta?.target as string[] | undefined;
            let field = 'unique field';
            if (target?.includes('name')) field = 'name';
            else if (target?.includes('email')) field = 'email';
            return NextResponse.json({ message: `Staff member with this ${field} already exists.`, error: error.message }, { status: 409 });
        }
        if (error.code === 'P2025') {
            return NextResponse.json({ message: 'Staff member not found for update.' }, { status: 404 });
        }
    }
    return NextResponse.json({ message: 'Failed to update staff member', error: error.message }, { status: 500 });
  }
}

// DELETE a staff member
export async function DELETE(request: NextRequest, { params }: { params: { staffId: string } }) {
  const { staffId } = params;
  try {
    // Add checks for dependencies if necessary (e.g., if staff is linked to requisitions, POs, fulfillments)
    // For example:
    // const requisitions = await prisma.requisition.count({ where: { OR: [{ requestedByStaffId: staffId }, { approvedById: staffId }] } });
    // if (requisitions > 0) return NextResponse.json({ message: 'Cannot delete staff member. They are linked to requisitions.' }, { status: 409 });
    
    await prisma.staffMember.delete({
      where: { id: staffId },
    });
    return NextResponse.json({ message: 'Staff member deleted successfully', id: staffId });
  } catch (error: any) {
    console.error(`API Error deleting staff member ${staffId}:`, error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        return NextResponse.json({ message: 'Staff member not found for deletion.' }, { status: 404 });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003'){
        return NextResponse.json({ message: 'Cannot delete staff member. They are referenced in other records (e.g., requisitions, POs, fulfillments). Please reassign or delete those records first.'}, { status: 409});
    }
    return NextResponse.json({ message: 'Failed to delete staff member', error: error.message }, { status: 500 });
  }
}
