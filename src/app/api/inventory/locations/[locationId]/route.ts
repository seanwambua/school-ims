
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { locationFormSchema } from '@/lib/schemas';
import { Prisma } from '@prisma/client';

// GET a single location by ID
export async function GET(request: NextRequest, { params }: { params: { locationId: string } }) {
  const { locationId } = params;
  try {
    const location = await prisma.storageLocation.findUnique({
      where: { id: locationId },
    });
    if (!location) {
      return NextResponse.json({ message: 'Location not found' }, { status: 404 });
    }
    return NextResponse.json(location);
  } catch (error: any) {
    console.error(`API Error fetching location ${locationId}:`, error);
    return NextResponse.json({ message: 'Failed to fetch location. An unexpected error occurred.' }, { status: 500 });
  }
}

// PUT (update) an existing location
export async function PUT(request: NextRequest, { params }: { params: { locationId: string } }) {
  const { locationId } = params;
  try {
    const body = await request.json();
    const validation = locationFormSchema.partial().safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ message: 'Invalid location data', errors: validation.error.format() }, { status: 400 });
    }
    const { name, description } = validation.data;

    const dataToUpdate: Prisma.StorageLocationUpdateInput = {};
    if (name !== undefined) dataToUpdate.name = name;
    if (description !== undefined) dataToUpdate.description = description;
    
    if (Object.keys(dataToUpdate).length === 0) {
        const currentLocation = await prisma.storageLocation.findUnique({ where: { id: locationId }});
         if (!currentLocation) return NextResponse.json({ message: 'Location not found for update.' }, { status: 404 });
        return NextResponse.json(currentLocation);
    }

    const updatedLocation = await prisma.storageLocation.update({
      where: { id: locationId },
      data: dataToUpdate,
    });
    return NextResponse.json(updatedLocation);
  } catch (error: any) {
    console.error(`API Error updating location ${locationId}:`, error);
     if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002' && error.meta?.target?.includes('name')) {
            return NextResponse.json({ message: 'Location name already exists.' }, { status: 409 });
        }
        if (error.code === 'P2025') { // Record to update not found
            return NextResponse.json({ message: 'Location not found for update.' }, { status: 404 });
        }
    }
    return NextResponse.json({ message: 'Failed to update location. An unexpected error occurred.' }, { status: 500 });
  }
}

// DELETE a location
export async function DELETE(request: NextRequest, { params }: { params: { locationId: string } }) {
  const { locationId } = params;
  try {
    const itemsInLocationCount = await prisma.item.count({
      where: { locationId: locationId },
    });

    if (itemsInLocationCount > 0) {
      return NextResponse.json({ message: `Cannot delete location. It is currently assigned to ${itemsInLocationCount} inventory item(s). Please reassign items first.` }, { status: 409 });
    }

    await prisma.storageLocation.delete({
      where: { id: locationId },
    });
    return NextResponse.json({ message: 'Location deleted successfully', id: locationId });
  } catch (error: any) {
    console.error(`API Error deleting location ${locationId}:`, error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') { // Record to delete not found
        return NextResponse.json({ message: 'Location not found for deletion.' }, { status: 404 });
    }
    return NextResponse.json({ message: 'Failed to delete location. An unexpected error occurred.' }, { status: 500 });
  }
}
