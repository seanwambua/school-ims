
import { NextResponse, type NextRequest } from 'next/server';
import { query } from '@/lib/db';
import { itemFormSchema } from '@/lib/schemas'; // Zod schema for validation
import type { Item } from '@/lib/types';

// GET all items
export async function GET(request: NextRequest) {
  try {
    const result = await query('SELECT id, name, description, category, quantity, unit, reorder_point AS "reorderPoint", location_id AS "locationId", supplier, last_updated AS "lastUpdated" FROM inventory_items ORDER BY name ASC', []);
    return NextResponse.json(result.rows);
  } catch (error: any) {
    console.error('API Error fetching items:', error);
    return NextResponse.json({ message: 'Failed to fetch items', error: error.message }, { status: 500 });
  }
}

// POST a new item
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = itemFormSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ message: 'Invalid item data', errors: validation.error.format() }, { status: 400 });
    }

    const { name, description, category, quantity, unit, reorderPoint, location, supplier } = validation.data;
    
    // TODO: If location is a name, you might need to fetch its ID first or handle it.
    // For now, assuming `location` in the form data will be the location_id (UUID) or null.
    // If location is provided as a name, you'd need another step to resolve it to an ID from storage_locations table.
    // For simplicity here, if location is a string, it's assumed to be the ID. This needs robust handling in a real app.
    const locationId = location || null;


    const result = await query(
      'INSERT INTO inventory_items (name, description, category, quantity, unit, reorder_point, location_id, supplier, last_updated) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW()) RETURNING id, name, description, category, quantity, unit, reorder_point AS "reorderPoint", location_id AS "locationId", supplier, last_updated AS "lastUpdated"',
      [name, description, category, quantity, unit, reorderPoint, locationId, supplier]
    );
    
    if (result.rows.length > 0) {
      return NextResponse.json(result.rows[0], { status: 201 });
    } else {
      return NextResponse.json({ message: 'Failed to create item, no rows returned.' }, { status: 500 });
    }
  } catch (error: any) {
    console.error('API Error creating item:', error);
    // Check for specific PostgreSQL errors, e.g., unique constraint violation
    if (error.code === '23505') { // Unique violation
        return NextResponse.json({ message: 'Failed to create item. An item with this name or identifier might already exist.', error: error.detail || error.message }, { status: 409 });
    }
    return NextResponse.json({ message: 'Failed to create item', error: error.message }, { status: 500 });
  }
}
