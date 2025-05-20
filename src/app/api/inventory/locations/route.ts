
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { locationFormSchema } from '@/lib/schemas';
import { Prisma } from '@prisma/client';

// GET all locations
export async function GET(request: NextRequest) {
  try {
    const locations = await prisma.storageLocation.findMany({
      orderBy: { name: 'asc' },
    });
    return NextResponse.json(locations);
  } catch (error: any) {
    let errorMessage = 'Failed to fetch locations.';
    let statusCode = 500;

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      console.error(`Prisma KnownRequestError fetching locations: Code ${error.code}`, error);
      if (error.code === 'P2021' || error.code === 'P2022') {
        errorMessage = `Database schema error: The 'StorageLocation' table or a required column might be missing. Ensure migrations are up to date.`;
        statusCode = 503;
      } else {
        errorMessage = `Database query error while fetching locations.`;
      }
    } else if (error instanceof Prisma.PrismaClientInitializationError) {
      errorMessage = `Database connection failed. Cannot fetch locations. Check DATABASE_URL and NeonDB/Prisma setup.`;
      console.error('Prisma ClientInitializationError fetching locations:', error);
      statusCode = 503;
    } else {
      console.error('API Error fetching locations (Non-Prisma):', error);
    }
    return NextResponse.json({ message: errorMessage, detail: error.message }, { status: statusCode });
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
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002' && error.meta?.target?.includes('name')) {
        return NextResponse.json({ message: 'Location name already exists.' }, { status: 409 });
    }
    return NextResponse.json({ message: 'Failed to create location. An unexpected error occurred.' }, { status: 500 });
  }
}
