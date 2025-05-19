
import { NextResponse, type NextRequest } from 'next/server';
import { query } from '@/lib/db';
import { locationFormSchema } from '@/lib/schemas'; // Zod schema for validation

// GET all locations
export async function GET(request: NextRequest) {
  try {
    const result = await query('SELECT id, name, description, last_updated AS "lastUpdated" FROM storage_locations ORDER BY name ASC', []);
    return NextResponse.json(result.rows);
  } catch (error: any) {
    console.error('API Error fetching locations:', error);
    return NextResponse.json({ message: 'Failed to fetch locations', error: error.message }, { status: 500 });
  }
}

// POST a new location
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = locationFormSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ message: 'Invalid location data', errors: validation.error.format() }, { status: 400 });
    }

    const { name, description } = validation.data;
    const result = await query(
      'INSERT INTO storage_locations (name, description, last_updated) VALUES ($1, $2, NOW()) RETURNING id, name, description, last_updated AS "lastUpdated"',
      [name, description]
    );
     if (result.rows.length > 0) {
      return NextResponse.json(result.rows[0], { status: 201 });
    } else {
      return NextResponse.json({ message: 'Failed to create location, no rows returned.' }, { status: 500 });
    }
  } catch (error: any) {
    console.error('API Error creating location:', error);
    if (error.code === '23505') { // Unique violation for name
        return NextResponse.json({ message: 'Location name already exists.', error: error.detail || error.message }, { status: 409 });
    }
    return NextResponse.json({ message: 'Failed to create location', error: error.message }, { status: 500 });
  }
}
