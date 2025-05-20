
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { staffFormSchema } from '@/lib/schemas';
import { Prisma } from '@prisma/client';
// Clerk removed

// GET all staff members
export async function GET(request: NextRequest) {
  try {
    const staffMembers = await prisma.staffMember.findMany({
      orderBy: { name: 'asc' },
    });
    return NextResponse.json(staffMembers);
  } catch (error: any) {
    console.error('API Error fetching staff members:', error);
    return NextResponse.json({ message: 'Failed to fetch staff members', error: error.message }, { status: 500 });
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
    // Since Clerk is removed, userId for Clerk is no longer applicable here.
    // The 'userId' field in StaffMember schema is now for a generic system user or null.
    const newStaffMember = await prisma.staffMember.create({
      data: {
        name,
        role,
        department,
        email,
        phone,
        // userId: null, // Or a system default user ID if you have one
      },
    });
    
    return NextResponse.json(newStaffMember, { status: 201 });
  } catch (error: any){
    console.error('API Error creating staff member:', error);
    return NextResponse.json({ message: 'Failed to create staff member', error: error.message }, { status: 500 });
  }
}