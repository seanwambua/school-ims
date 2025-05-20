
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { staffFormSchema } from '@/lib/schemas';
import { Prisma } from '@prisma/client';

// GET all staff members
export async function GET(request: NextRequest) {
  try {
    const staffMembers = await prisma.staffMember.findMany({
      orderBy: { name: 'asc' },
    });
    return NextResponse.json(staffMembers);
  } catch (error: any) {
    console.error('API Error fetching staff members:', error);
    return NextResponse.json({ message: 'Failed to fetch staff members. An unexpected error occurred.' }, { status: 500 });
  }
}

// POST a new staff member
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = staffFormSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ message: 'Invalid staff member data', errors: validation.error.format() }, { status: 400 });
    }

    const { name, role, department, email, phone } = validation.data;
    const newStaffMember = await prisma.staffMember.create({
      data: {
        name,
        role,
        department,
        email,
        phone,
        userId: null, // Explicitly null as Clerk is removed
      },
    });
    
    return NextResponse.json(newStaffMember, { status: 201 });
  } catch (error: any){
    console.error('API Error creating staff member:', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const target = error.meta?.target as string[] | undefined;
        let field = 'unique field';
        if (target?.includes('name')) field = 'name'; // This assumes you have a unique constraint on name
        else if (target?.includes('email') && email) field = 'email';
        return NextResponse.json({ message: `Staff member with this ${field} already exists.` }, { status: 409 });
    }
    return NextResponse.json({ message: 'Failed to create staff member. An unexpected error occurred.' }, { status: 500 });
  }
}
