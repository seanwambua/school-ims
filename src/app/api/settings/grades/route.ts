
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { gradeFormSchema } from '@/lib/schemas';
import { Prisma } from '@prisma/client';

// GET all grades
export async function GET(request: NextRequest) {
  try {
    const grades = await prisma.grade.findMany({
      orderBy: { name: 'asc' },
    });
    return NextResponse.json(grades);
  } catch (error: any) {
    console.error('API Error fetching grades:', error);
    return NextResponse.json({ message: 'Failed to fetch grades/classes. An unexpected error occurred.' }, { status: 500 });
  }
}

// POST a new grade
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = gradeFormSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ message: 'Invalid grade/class data', errors: validation.error.format() }, { status: 400 });
    }

    const { name, teacherInCharge, studentEnrollment } = validation.data;
    const newGrade = await prisma.grade.create({
      data: {
        name,
        teacherInCharge,
        studentEnrollment,
      },
    });
    
    return NextResponse.json(newGrade, { status: 201 });
  } catch (error: any) {
    console.error('API Error creating grade/class:', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002' && error.meta?.target?.includes('name')) {
        return NextResponse.json({ message: 'Grade/Class name already exists.' }, { status: 409 });
    }
    return NextResponse.json({ message: 'Failed to create grade/class. An unexpected error occurred.' }, { status: 500 });
  }
}
