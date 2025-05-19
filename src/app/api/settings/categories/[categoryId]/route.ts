
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { categoryFormSchema } from '@/lib/schemas';

// GET a single category by ID
export async function GET(request: NextRequest, { params }: { params: { categoryId: string } }) {
  const { categoryId } = params;
  try {
    const category = await prisma.category.findUnique({
      where: { id: categoryId },
    });
    if (!category) {
      return NextResponse.json({ message: 'Category not found' }, { status: 404 });
    }
    return NextResponse.json(category);
  } catch (error: any) {
    console.error(`API Error fetching category ${categoryId}:`, error);
    return NextResponse.json({ message: 'Failed to fetch category', error: error.message }, { status: 500 });
  }
}

// PUT (update) an existing category
export async function PUT(request: NextRequest, { params }: { params: { categoryId: string } }) {
  const { categoryId } = params;
  try {
    const body = await request.json();
    const validation = categoryFormSchema.partial().safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ message: 'Invalid category data', errors: validation.error.format() }, { status: 400 });
    }
    const { name } = validation.data;

    if (!name) {
        return NextResponse.json({ message: 'Category name cannot be empty for update.' }, { status: 400 });
    }
    
    const updatedCategory = await prisma.category.update({
      where: { id: categoryId },
      data: { name },
    });
    return NextResponse.json(updatedCategory);
  } catch (error: any) {
    console.error(`API Error updating category ${categoryId}:`, error);
     if (error.code === 'P2002' && error.meta?.target?.includes('name')) {
        return NextResponse.json({ message: 'Category name already exists.', error: error.message }, { status: 409 });
    }
    if (error.code === 'P2025') {
        return NextResponse.json({ message: 'Category not found for update.' }, { status: 404 });
    }
    return NextResponse.json({ message: 'Failed to update category', error: error.message }, { status: 500 });
  }
}

// DELETE a category
export async function DELETE(request: NextRequest, { params }: { params: { categoryId: string } }) {
  const { categoryId } = params;
  try {
    // Check if any items are using this category
    const itemsUsingCategory = await prisma.item.count({
      where: { categoryId: categoryId },
    });

    if (itemsUsingCategory > 0) {
      return NextResponse.json({ 
        message: `Cannot delete category. It is currently assigned to ${itemsUsingCategory} item(s). Please reassign items first.` 
      }, { status: 409 }); // 409 Conflict
    }

    await prisma.category.delete({
      where: { id: categoryId },
    });
    return NextResponse.json({ message: 'Category deleted successfully', id: categoryId });
  } catch (error: any) {
    console.error(`API Error deleting category ${categoryId}:`, error);
    if (error.code === 'P2025') {
        return NextResponse.json({ message: 'Category not found for deletion.' }, { status: 404 });
    }
    return NextResponse.json({ message: 'Failed to delete category', error: error.message }, { status: 500 });
  }
}

    