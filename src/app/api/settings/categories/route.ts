
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { categoryFormSchema } from '@/lib/schemas';
// No Clerk needed

// GET all categories
export async function GET(request: NextRequest) {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: 'asc' },
    });
    return NextResponse.json(categories);
  } catch (error: any) {
    console.error('API Error fetching categories:', error);
    return NextResponse.json({ message: 'Failed to fetch categories', error: error.message }, { status: 500 });
  }
}

// POST a new category
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = categoryFormSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ message: 'Invalid category data', errors: validation.error.format() }, { status: 400 });
    }

    const { name } = validation.data;
    const newCategory = await prisma.category.create({
      data: { name },
    });
    
    return NextResponse.json(newCategory, { status: 201 });
  } catch (error: any) {
    console.error('API Error creating category:', error);
    if (error.code === 'P2002' && error.meta?.target?.includes('name')) {
        return NextResponse.json({ message: 'Category name already exists.', error: error.message }, { status: 409 });
    }
    return NextResponse.json({ message: 'Failed to create category', error: error.message }, { status: 500 });
  }
}

