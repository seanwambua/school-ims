import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { locationFormSchema } from '@/lib/schemas';
// No Clerk auth needed for these global entities typically

// GET all locations
export async function GET(request: NextRequest) {
  try {
    const locations = await prisma.storageLocation.findMany({
      orderBy: { name: 'asc' },
    });
    return NextResponse.json(locations);
  } catch (error: any) {
    console.error('API Error fetching locations:', error);
    return NextResponse.json({ message: 'Failed to fetch locations', error: error.message }, { status: 500 });
  }
}

// POST a new location
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = locationFormSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ message: 'Invalid location data', errors: validation.error.format() }, { status: 400 });
    }

    const { name, description } = validation.data;
    const newLocation = await prisma.storageLocation.create({
      data: {
        name,
        description,
      },
    });
    
    return NextResponse.json(newLocation, { status: 201 });
  } catch (error: any) {
    console.error('API Error creating location:', error);
    if (error.code === 'P2002' && error.meta?.target?.includes('name')) {
        return NextResponse.json({ message: 'Location name already exists.', error: error.message }, { status: 409 });
    }
    return NextResponse.json({ message: 'Failed to create location', error: error.message }, { status: 500 });
  }
}