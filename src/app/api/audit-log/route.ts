
import { NextResponse, type NextRequest } from 'next/server';
import clientPromise, { dbName } from '@/lib/mongodb';
import type { AuditLogEntry, AuditLogActionType, AuditLogStatus } from '@/lib/types';
import { ObjectId } from 'mongodb';
import { z } from 'zod';
import { getAuth } from '@clerk/nextjs/server';

const auditLogEntrySchema = z.object({
  action: z.string(), 
  details: z.string(),
  status: z.enum(['success', 'failure', 'pending', 'info']),
  targetId: z.string().optional(),
  previousState: z.record(z.any()).optional(),
  newState: z.record(z.any()).optional(),
  timestampValue: z.string().datetime(), 
  // User will be taken from Clerk session server-side
});

export interface AuditLogEntryFromDB extends Omit<AuditLogEntry, 'id' | 'timestamp'> {
  _id: ObjectId;
  timestamp: Date;
}

export async function POST(request: NextRequest) {
  try {
    const { userId, sessionClaims } = getAuth(request);
    const userEmail = sessionClaims?.email || userId || "System/Unknown"; // Prefer email, fallback to userId, then to generic

    const body = await request.json();
    // Remove user from body if present, as we're taking it from Clerk
    const { user, ...restOfBody } = body; 
    const validation = auditLogEntrySchema.safeParse(restOfBody);

    if (!validation.success) {
      return NextResponse.json({ error: "Invalid input", details: validation.error.flatten() }, { status: 400 });
    }
    
    const entryData = validation.data;

    const client = await clientPromise;
    const db = client.db(dbName);
    const collection = db.collection<Omit<AuditLogEntryFromDB, '_id'>>('audit_logs');

    const newEntry = {
      action: entryData.action as AuditLogActionType,
      user: userEmail, // Use user from Clerk
      details: entryData.details,
      status: entryData.status,
      targetId: entryData.targetId,
      previousState: entryData.previousState,
      newState: entryData.newState,
      timestamp: new Date(entryData.timestampValue),
    };

    const result = await collection.insertOne(newEntry);
    
    return NextResponse.json({ ...newEntry, id: result.insertedId.toHexString() }, { status: 201 });

  } catch (error: any) {
    console.error('Error adding audit log entry via API:', error);
    let detailedMessage = 'Failed to add audit log entry.';
    if (error.name && error.message) {
        detailedMessage += ` MongoDB Error (${error.name}): ${error.message}`;
    } else if (error instanceof SyntaxError) { 
        detailedMessage = 'Invalid JSON payload.';
    } else {
        detailedMessage += ` Unexpected error: ${String(error)}`;
    }
    return NextResponse.json({ error: detailedMessage }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const { userId } = getAuth(request);
    // Optional: Restrict access to audit logs if needed
    // if (!userId || !userHasPermissionToViewAuditLogs(userId)) { 
    //   return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    // }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '50', 10);
    
    const filters: any = {};
    if (searchParams.has('action') && searchParams.get('action') !== 'all') filters.action = searchParams.get('action');
    if (searchParams.has('user')) filters.user = { $regex: searchParams.get('user'), $options: 'i' };
    if (searchParams.has('status') && searchParams.get('status') !== 'all') filters.status = searchParams.get('status');
    if (searchParams.has('startDate') || searchParams.has('endDate')) {
      filters.timestamp = {};
      if (searchParams.has('startDate')) filters.timestamp.$gte = new Date(searchParams.get('startDate')!);
      if (searchParams.has('endDate')) {
        const endDate = new Date(searchParams.get('endDate')!);
        endDate.setHours(23, 59, 59, 999);
        filters.timestamp.$lte = endDate;
      }
    }
    if (searchParams.has('searchTerm')) {
      const searchTerm = searchParams.get('searchTerm');
      const searchRegex = { $regex: searchTerm, $options: 'i' };
      filters.$or = [
        { details: searchRegex },
        { targetId: searchRegex },
        { user: searchRegex },
        { action: searchRegex },
        { status: searchRegex },
      ];
    }

    const sortField = searchParams.get('sortField') || 'timestamp';
    const sortDirection = searchParams.get('sortDirection') === 'asc' ? 1 : -1;
    const sortOptions: any = {};
    sortOptions[sortField === 'id' ? '_id' : sortField] = sortDirection;

    const client = await clientPromise;
    const db = client.db(dbName);
    const collection = db.collection<AuditLogEntryFromDB>('audit_logs');
    
    const skip = (page - 1) * limit;

    const logsFromDb = await collection.find(filters).sort(sortOptions).skip(skip).limit(limit).toArray();
    const totalCount = await collection.countDocuments(filters);
    
    const logs = logsFromDb.map(log => ({
      ...(log as Omit<AuditLogEntryFromDB, '_id' | 'timestamp'>),
      id: log._id.toHexString(),
      timestamp: new Date(log.timestamp),
    }));

    return NextResponse.json({ logs, totalCount });

  } catch (error: any) {
    console.error('Error fetching audit log entries via API:', error);
    let detailedMessage = 'Failed to fetch audit log entries.';
     if (error.name && error.message) {
        detailedMessage += ` Details: ${error.name} - ${error.message}`;
        if ((error as any).code) { 
            detailedMessage += ` (Code: ${(error as any).code})`;
        }
    } else {
        detailedMessage += ` Unexpected error: ${String(error)}`;
    }
    return NextResponse.json({ error: detailedMessage }, { status: 500 });
  }
}
