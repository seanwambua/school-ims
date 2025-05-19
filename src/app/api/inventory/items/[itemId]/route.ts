
import { NextResponse, type NextRequest } from 'next/server';
import { query } from '@/lib/db';
import { itemFormSchema } from '@/lib/schemas'; // Zod schema for validation

// GET a single item by ID
export async function GET(request: NextRequest, { params }: { params: { itemId: string } }) {
  const { itemId } = params;
  try {
    const result = await query('SELECT id, name, description, category, quantity, unit, reorder_point AS "reorderPoint", location_id AS "locationId", supplier, last_updated AS "lastUpdated" FROM inventory_items WHERE id = $1', [itemId]);
    if (result.rows.length === 0) {
      return NextResponse.json({ message: 'Item not found' }, { status: 404 });
    }
    return NextResponse.json(result.rows[0]);
  } catch (error: any) {
    console.error(`API Error fetching item ${itemId}:`, error);
    return NextResponse.json({ message: 'Failed to fetch item', error: error.message }, { status: 500 });
  }
}

// PUT (update) an existing item
export async function PUT(request: NextRequest, { params }: { params: { itemId: string } }) {
  const { itemId } = params;
  try {
    const body = await request.json();
    // Use partial validation as not all fields are required for an update
    const validation = itemFormSchema.partial().safeParse(body); 

    if (!validation.success) {
      return NextResponse.json({ message: 'Invalid item data', errors: validation.error.format() }, { status: 400 });
    }

    const { name, description, category, quantity, unit, reorderPoint, location, supplier } = validation.data;
    
    // Similar to POST, handle location ID resolution if necessary
    const locationId = location || null; 

    const result = await query(
      'UPDATE inventory_items SET name = COALESCE($1, name), description = COALESCE($2, description), category = COALESCE($3, category), quantity = COALESCE($4, quantity), unit = COALESCE($5, unit), reorder_point = COALESCE($6, reorder_point), location_id = COALESCE($7, location_id), supplier = COALESCE($8, supplier), last_updated = NOW() WHERE id = $9 RETURNING id, name, description, category, quantity, unit, reorder_point AS "reorderPoint", location_id AS "locationId", supplier, last_updated AS "lastUpdated"',
      [name, description, category, quantity, unit, reorderPoint, locationId, supplier, itemId]
    );
    if (result.rows.length === 0) {
      return NextResponse.json({ message: 'Item not found or no update made' }, { status: 404 });
    }
    return NextResponse.json(result.rows[0]);
  } catch (error: any) {
    console.error(`API Error updating item ${itemId}:`, error);
     if (error.code === '23505') { // Unique violation
        return NextResponse.json({ message: 'Failed to update item. An item with this name or identifier might already exist.', error: error.detail || error.message }, { status: 409 });
    }
    return NextResponse.json({ message: 'Failed to update item', error: error.message }, { status: 500 });
  }
}

// DELETE an item
export async function DELETE(request: NextRequest, { params }: { params: { itemId: string } }) {
  const { itemId } = params;
  try {
    const result = await query('DELETE FROM inventory_items WHERE id = $1 RETURNING id', [itemId]);
    if (result.rowCount === 0) {
      return NextResponse.json({ message: 'Item not found' }, { status: 404 });
    }
    return NextResponse.json({ message: 'Item deleted successfully', id: itemId });
  } catch (error: any) {
    console.error(`API Error deleting item ${itemId}:`, error);
    return NextResponse.json({ message: 'Failed to delete item', error: error.message }, { status: 500 });
  }
}
