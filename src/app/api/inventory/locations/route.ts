
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { locationFormSchema } from '@/lib/schemas';
import { Prisma } from '@prisma/client'; // Import Prisma

// GET all locations
export async function GET(request: NextRequest) {
  try {
    const locations = await prisma.storageLocation.findMany({
      orderBy: { name: 'asc' },
    });
    return NextResponse.json(locations);
  } catch (error: any) {
    // Log the full error object and its type for better server-side debugging
    console.error('[API/LOCATIONS_GET] Error fetching locations. Error Type:', Object.prototype.toString.call(error));
    console.error('[API/LOCATIONS_GET] Full error object:', JSON.stringify(error, Object.getOwnPropertyNames(error)));
    
    let errorMessage = 'Failed to fetch locations. An unexpected error occurred on the server.';
    let statusCode = 500;
    let errorDetail = error.message;

    if (error instanceof Prisma.PrismaClientInitializationError) {
      errorMessage = `Database connection failed. Cannot fetch locations. Detail: ${error.message}`;
      statusCode = 503; // Service Unavailable
      errorDetail = error.message;
      console.error('[API/LOCATIONS_GET] PrismaClientInitializationError:', error.message);
    } else if (error instanceof Prisma.PrismaClientKnownRequestError) {
      errorDetail = `Code: ${error.code}. Meta: ${JSON.stringify(error.meta)}. Message: ${error.message}`;
      if (error.code === 'P2021' || error.code === 'P2022') { // Table or column does not exist
        errorMessage = `Database schema error: The 'StorageLocation' table or a required column might be missing. Please ensure migrations are run.`;
        statusCode = 503; // Service Unavailable
      } else {
        errorMessage = `Database query error while fetching locations.`;
      }
      console.error(`[API/LOCATIONS_GET] PrismaClientKnownRequestError (Code: ${error.code}):`, error.message);
    } else if (error instanceof Prisma.PrismaClientRustPanicError) {
        errorMessage = `A critical error occurred in the Prisma query engine while fetching locations.`;
        errorDetail = error.message;
        console.error('[API/LOCATIONS_GET] PrismaClientRustPanicError:', error.message);
    }
    else {
      // For any other type of error
      console.error('[API/LOCATIONS_GET] Non-Prisma error:', error.message, error.stack);
    }
    
    // Return a structured error response
    return NextResponse.json({ message: errorMessage, detail: errorDetail }, { status: statusCode });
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
    console.error('[API/LOCATIONS_POST] Error creating location:', error);
    if (error.code === 'P2002' && error.meta?.target?.includes('name')) {
        return NextResponse.json({ message: 'Location name already exists.', detail: error.message }, { status: 409 });
    }
    return NextResponse.json({ message: 'Failed to create location', detail: error.message }, { status: 500 });
  }
}
