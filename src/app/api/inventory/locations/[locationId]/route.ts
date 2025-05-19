
import { NextResponse, type NextRequest } from 'next/server';
import { query } from '@/lib/db';
import { locationFormSchema } from '@/lib/schemas';

// GET a single location by ID
export async function GET(request: NextRequest, { params }: { params: { locationId: string } }) {
  const { locationId } = params;
  try {
    const result = await query('SELECT id, name, description, last_updated AS "lastUpdated" FROM storage_locations WHERE id = $1', [locationId]);
    if (result.rows.length === 0) {
      return NextResponse.json({ message: 'Location not found' }, { status: 404 });
    }
    return NextResponse.json(result.rows[0]);
  } catch (error: any) {
    console.error(`API Error fetching location ${locationId}:`, error);
    return NextResponse.json({ message: 'Failed to fetch location', error: error.message }, { status: 500 });
  }
}

// PUT (update) an existing location
export async function PUT(request: NextRequest, { params }: { params: { locationId: string } }) {
  const { locationId } = params;
  try {
    const body = await request.json();
    const validation = locationFormSchema.partial().safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ message: 'Invalid location data', errors: validation.error.format() }, { status: 400 });
    }
    const { name, description } = validation.data;

    const result = await query(
      'UPDATE storage_locations SET name = COALESCE($1, name), description = COALESCE($2, description), last_updated = NOW() WHERE id = $3 RETURNING id, name, description, last_updated AS "lastUpdated"',
      [name, description, locationId]
    );
    if (result.rows.length === 0) {
      return NextResponse.json({ message: 'Location not found or no update made' }, { status: 404 });
    }
    return NextResponse.json(result.rows[0]);
  } catch (error: any) {
    console.error(`API Error updating location ${locationId}:`, error);
     if (error.code === '23505') { // Unique violation for name
        return NextResponse.json({ message: 'Location name already exists.', error: error.detail || error.message }, { status: 409 });
    }
    return NextResponse.json({ message: 'Failed to update location', error: error.message }, { status: 500 });
  }
}

// DELETE a location
export async function DELETE(request: NextRequest, { params }: { params: { locationId: string } }) {
  const { locationId } = params;
  try {
    // Check if any items are using this location
    const itemsInLocationResult = await query('SELECT COUNT(*) FROM inventory_items WHERE location_id = $1', [locationId]);
    if (parseInt(itemsInLocationResult.rows[0].count, 10) > 0) {
      return NextResponse.json({ message: 'Cannot delete location. It is currently assigned to one or more inventory items. Please reassign items first.' }, { status: 409 }); // 409 Conflict
    }

    const result = await query('DELETE FROM storage_locations WHERE id = $1 RETURNING id', [locationId]);
    if (result.rowCount === 0) {
      return NextResponse.json({ message: 'Location not found' }, { status: 404 });
    }
    return NextResponse.json({ message: 'Location deleted successfully', id: locationId });
  } catch (error: any) {
    console.error(`API Error deleting location ${locationId}:`, error);
    return NextResponse.json({ message: 'Failed to delete location', error: error.message }, { status: 500 });
  }
}
