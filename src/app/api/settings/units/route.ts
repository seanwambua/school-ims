
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { unitFormSchema } from '@/lib/schemas'; 
import { Prisma } from '@prisma/client';

// GET all units
export async function GET(request: NextRequest) {
  try {
    const units = await prisma.unit.findMany({
      orderBy: { name: 'asc' },
    });
    return NextResponse.json(units);
  } catch (error: any) {
    console.error('API Error fetching units:', error);
    return NextResponse.json({ message: 'Failed to fetch units. An unexpected error occurred.' }, { status: 500 });
  }
}

// POST a new unit
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = unitFormSchema.safeParse(body); 

    if (!validation.success) {
      return NextResponse.json({ message: 'Invalid unit data', errors: validation.error.format() }, { status: 400 });
    }

    const { name } = validation.data;
    const newUnit = await prisma.unit.create({
      data: { name },
    });
    
    return NextResponse.json(newUnit, { status: 201 });
  } catch (error: any) {
    console.error('API Error creating unit:', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002' && error.meta?.target?.includes('name')) {
        return NextResponse.json({ message: 'Unit name already exists.' }, { status: 409 });
    }
    return NextResponse.json({ message: 'Failed to create unit. An unexpected error occurred.' }, { status: 500 });
  }
}
