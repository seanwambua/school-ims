
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { gradeFormSchema } from '@/lib/schemas';
import { Prisma } from '@prisma/client';

// GET a single grade by ID
export async function GET(request: NextRequest, { params }: { params: { gradeId: string } }) {
  const { gradeId } = params;
  try {
    const grade = await prisma.grade.findUnique({
      where: { id: gradeId },
    });
    if (!grade) {
      return NextResponse.json({ message: 'Grade/Class not found' }, { status: 404 });
    }
    return NextResponse.json(grade);
  } catch (error: any) {
    console.error(`API Error fetching grade ${gradeId}:`, error);
    return NextResponse.json({ message: 'Failed to fetch grade/class', error: error.message }, { status: 500 });
  }
}

// PUT (update) an existing grade
export async function PUT(request: NextRequest, { params }: { params: { gradeId: string } }) {
  const { gradeId } = params;
  try {
    const body = await request.json();
    const validation = gradeFormSchema.partial().safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ message: 'Invalid grade/class data', errors: validation.error.format() }, { status: 400 });
    }
    
    const dataToUpdate: Prisma.GradeUpdateInput = {};
    const validatedData = validation.data;

    if (validatedData.name !== undefined) dataToUpdate.name = validatedData.name;
    if (validatedData.teacherInCharge !== undefined) dataToUpdate.teacherInCharge = validatedData.teacherInCharge;
    if (validatedData.studentEnrollment !== undefined) dataToUpdate.studentEnrollment = validatedData.studentEnrollment;

    if (Object.keys(dataToUpdate).length === 0) {
        const currentGrade = await prisma.grade.findUnique({ where: { id: gradeId }});
        if (!currentGrade) return NextResponse.json({ message: 'Grade/Class not found for update.' }, { status: 404 });
        return NextResponse.json(currentGrade);
    }

    const updatedGrade = await prisma.grade.update({
      where: { id: gradeId },
      data: dataToUpdate,
    });
    return NextResponse.json(updatedGrade);
  } catch (error: any) {
    console.error(`API Error updating grade ${gradeId}:`, error);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002' && error.meta?.target?.includes('name')) {
            return NextResponse.json({ message: 'Grade/Class name already exists.', error: error.message }, { status: 409 });
        }
        if (error.code === 'P2025') {
            return NextResponse.json({ message: 'Grade/Class not found for update.' }, { status: 404 });
        }
    }
    return NextResponse.json({ message: 'Failed to update grade/class', error: error.message }, { status: 500 });
  }
}

// DELETE a grade
export async function DELETE(request: NextRequest, { params }: { params: { gradeId: string } }) {
  const { gradeId } = params;
  try {
    // Add checks for dependencies if necessary
    // const requisitions = await prisma.requisition.count({ where: { requestedByGradeId: gradeId } });
    // if (requisitions > 0) return NextResponse.json({ message: 'Cannot delete grade. It is linked to requisitions.' }, { status: 409 });

    await prisma.grade.delete({
      where: { id: gradeId },
    });
    return NextResponse.json({ message: 'Grade/Class deleted successfully', id: gradeId });
  } catch (error: any) {
    console.error(`API Error deleting grade ${gradeId}:`, error);
     if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        return NextResponse.json({ message: 'Grade/Class not found for deletion.' }, { status: 404 });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003'){
        return NextResponse.json({ message: 'Cannot delete grade/class. It is referenced in other records (e.g., requisitions, fulfillments). Please reassign or delete those records first.'}, { status: 409});
    }
    return NextResponse.json({ message: 'Failed to delete grade/class', error: error.message }, { status: 500 });
  }
}
