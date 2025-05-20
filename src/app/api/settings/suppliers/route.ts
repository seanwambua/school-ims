
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { supplierFormSchema } from '@/lib/schemas'; 
import { Prisma } from '@prisma/client';

// GET all suppliers
export async function GET(request: NextRequest) {
  try {
    const suppliers = await prisma.supplier.findMany({
      orderBy: { name: 'asc' },
    });
    return NextResponse.json(suppliers);
  } catch (error: any) {
    console.error('API Error fetching suppliers:', error);
    return NextResponse.json({ message: 'Failed to fetch suppliers. An unexpected error occurred.' }, { status: 500 });
  }
}

// POST a new supplier
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = supplierFormSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ message: 'Invalid supplier data', errors: validation.error.format() }, { status: 400 });
    }

    const { name, contactName, contactEmail, contactPhone } = validation.data;
    const newSupplier = await prisma.supplier.create({
      data: { name, contactName, contactEmail, contactPhone },
    });
    
    return NextResponse.json(newSupplier, { status: 201 });
  } catch (error: any) {
    console.error('API Error creating supplier:', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002' && error.meta?.target?.includes('name')) {
        return NextResponse.json({ message: 'Supplier name already exists.' }, { status: 409 });
    }
    return NextResponse.json({ message: 'Failed to create supplier. An unexpected error occurred.' }, { status: 500 });
  }
}
