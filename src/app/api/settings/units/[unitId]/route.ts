
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { unitFormSchema } from '@/lib/schemas';

// GET a single unit by ID
export async function GET(request: NextRequest, { params }: { params: { unitId: string } }) {
  const { unitId } = params;
  try {
    const unit = await prisma.unit.findUnique({
      where: { id: unitId },
    });
    if (!unit) {
      return NextResponse.json({ message: 'Unit not found' }, { status: 404 });
    }
    return NextResponse.json(unit);
  } catch (error: any) {
    console.error(`API Error fetching unit ${unitId}:`, error);
    return NextResponse.json({ message: 'Failed to fetch unit', error: error.message }, { status: 500 });
  }
}

// PUT (update) an existing unit
export async function PUT(request: NextRequest, { params }: { params: { unitId: string } }) {
  const { unitId } = params;
  try {
    const body = await request.json();
    const validation = unitFormSchema.partial().safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ message: 'Invalid unit data', errors: validation.error.format() }, { status: 400 });
    }
    const { name } = validation.data;

    if (!name) {
        return NextResponse.json({ message: 'Unit name cannot be empty for update.' }, { status: 400 });
    }
    
    const updatedUnit = await prisma.unit.update({
      where: { id: unitId },
      data: { name },
    });
    return NextResponse.json(updatedUnit);
  } catch (error: any) {
    console.error(`API Error updating unit ${unitId}:`, error);
     if (error.code === 'P2002' && error.meta?.target?.includes('name')) {
        return NextResponse.json({ message: 'Unit name already exists.', error: error.message }, { status: 409 });
    }
    if (error.code === 'P2025') {
        return NextResponse.json({ message: 'Unit not found for update.' }, { status: 404 });
    }
    return NextResponse.json({ message: 'Failed to update unit', error: error.message }, { status: 500 });
  }
}

// DELETE a unit
export async function DELETE(request: NextRequest, { params }: { params: { unitId: string } }) {
  const { unitId } = params;
  try {
    const itemsUsingUnit = await prisma.item.count({
      where: { unitId: unitId },
    });

    if (itemsUsingUnit > 0) {
      return NextResponse.json({ 
        message: `Cannot delete unit. It is currently assigned to ${itemsUsingUnit} item(s). Please reassign items first.` 
      }, { status: 409 });
    }

    await prisma.unit.delete({
      where: { id: unitId },
    });
    return NextResponse.json({ message: 'Unit deleted successfully', id: unitId });
  } catch (error: any) {
    console.error(`API Error deleting unit ${unitId}:`, error);
    if (error.code === 'P2025') {
        return NextResponse.json({ message: 'Unit not found for deletion.' }, { status: 404 });
    }
    return NextResponse.json({ message: 'Failed to delete unit', error: error.message }, { status: 500 });
  }
}

    