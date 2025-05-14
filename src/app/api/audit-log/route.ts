
import { NextResponse, type NextRequest } from 'next/server';
import clientPromise, { dbName } from '@/lib/mongodb'; 
import type { AuditLogEntry, AuditLogActionType, AuditLogStatus } from '@/lib/types';
import { ObjectId } from 'mongodb';
import { z } from 'zod';
import { getAuth } from '@clerk/nextjs/server';

// Schema for the data coming from the client-side logAuditEvent
const auditLogPayloadSchema = z.object({
  action: z.string(),
  details: z.string(),
  status: z.enum(['success', 'failure', 'pending', 'info']),
  user: z.string(), // This will be the user identifier (displayName, email, or userId)
  targetId: z.string().optional(),
  previousState: z.record(z.any()).optional(),
  newState: z.record(z.any()).optional(),
  timestampValue: z.string().datetime(), // Expecting ISO string from client
});

export interface AuditLogEntryFromDB extends Omit<AuditLogEntry, 'id' | 'timestamp'> {
  _id: ObjectId;
  timestamp: Date;
}

export async function POST(request: NextRequest) {
  let mongoClient: import('mongodb').MongoClient | undefined;
  try {
    // Clerk auth for server-side logging context (e.g., if API is called by another server process)
    // For client-side calls, the 'user' field in payload is primary.
    const { userId: clerkUserId, sessionClaims } = getAuth(request);
    const serverFallbackUser = sessionClaims?.email || clerkUserId || "ServerProcess/Unknown";

    const body = await request.json();
    const validation = auditLogPayloadSchema.safeParse(body);

    if (!validation.success) {
      console.error("Audit log payload validation failed:", validation.error.flatten());
      return NextResponse.json({ error: "Invalid input for audit log", details: validation.error.flatten() }, { status: 400 });
    }
    
    const payloadData = validation.data;

    mongoClient = await clientPromise;
    const db = mongoClient.db(dbName); 
    const collection = db.collection<Omit<AuditLogEntryFromDB, '_id'>>('audit_logs');

    // Use the 'user' from payloadData, which should be the pre-formatted user identifier
    const userForLog = payloadData.user || serverFallbackUser; 

    const newEntry = {
      action: payloadData.action as AuditLogActionType,
      user: userForLog,
      details: payloadData.details,
      status: payloadData.status as AuditLogStatus,
      targetId: payloadData.targetId,
      previousState: payloadData.previousState,
      newState: payloadData.newState,
      timestamp: new Date(payloadData.timestampValue), // Convert ISO string back to Date
    };

    const result = await collection.insertOne(newEntry);
    
    const createdEntryWithId = { ...newEntry, id: result.insertedId.toHexString() };
    
    return NextResponse.json(createdEntryWithId, { status: 201 });

  } catch (error: any) {
    console.error('Error in POST /api/audit-log:', error);
    let detailedMessage = 'Failed to add audit log entry.';
    if (error.name === 'MongoServerSelectionError') {
        detailedMessage = `MongoDB Connection Error: ${error.message}. Please check server logs and MongoDB Atlas connectivity (IP Whitelist, URI, credentials).`;
    } else if (error instanceof SyntaxError) { 
        detailedMessage = 'Invalid JSON payload received for audit log.';
    } else if (error.name && error.message) {
        detailedMessage += ` MongoDB Error (${error.name}): ${error.message}`;
    } else {
        detailedMessage += ` Unexpected error: ${String(error)}`;
    }
    return NextResponse.json({ error: detailedMessage, diagnostic: { name: error.name, message: error.message, code: error.code } }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  let mongoClient: import('mongodb').MongoClient | undefined;
  try {
    const { userId } = getAuth(request);
    // It's good practice to protect audit log viewing
    if (!userId) { 
      return NextResponse.json({ error: "Forbidden: User not authenticated to view audit logs." }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '50', 10);
    
    const filters: any = {};
    if (searchParams.has('action') && searchParams.get('action') !== 'all') filters.action = searchParams.get('action');
    if (searchParams.has('user') && searchParams.get('user')?.trim()) filters.user = { $regex: searchParams.get('user'), $options: 'i' };
    if (searchParams.has('status') && searchParams.get('status') !== 'all') filters.status = searchParams.get('status');
    if (searchParams.has('startDate') || searchParams.has('endDate')) {
      filters.timestamp = {};
      if (searchParams.has('startDate') && searchParams.get('startDate')?.trim()) filters.timestamp.$gte = new Date(searchParams.get('startDate')!);
      if (searchParams.has('endDate') && searchParams.get('endDate')?.trim()) {
        const endDate = new Date(searchParams.get('endDate')!);
        endDate.setHours(23, 59, 59, 999); // Set to end of day
        filters.timestamp.$lte = endDate;
      }
    }
    if (searchParams.has('searchTerm') && searchParams.get('searchTerm')?.trim()) {
      const searchTermValue = searchParams.get('searchTerm');
      const searchRegex = { $regex: searchTermValue, $options: 'i' };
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

    mongoClient = await clientPromise;
    const db = mongoClient.db(dbName); 
    const collection = db.collection<AuditLogEntryFromDB>('audit_logs');
    
    const skip = (page - 1) * limit;

    const logsFromDb = await collection.find(filters).sort(sortOptions).skip(skip).limit(limit).toArray();
    const totalCount = await collection.countDocuments(filters);
    
    const logs: AuditLogEntry[] = logsFromDb.map(log => ({
      id: log._id.toHexString(),
      timestamp: new Date(log.timestamp), // Ensure it's a Date object
      action: log.action as AuditLogActionType,
      user: log.user,
      details: log.details,
      status: log.status as AuditLogStatus,
      targetId: log.targetId,
      previousState: log.previousState,
      newState: log.newState,
    }));

    return NextResponse.json({ logs, totalCount });

  } catch (error: any) {
    console.error('Error in GET /api/audit-log:', error);
    let detailedMessage = 'Failed to fetch audit log entries.';
     if (error.name === 'MongoServerSelectionError') {
        detailedMessage = `MongoDB Connection Error: ${error.message}. Please check server logs and MongoDB Atlas connectivity (IP Whitelist, URI, credentials).`;
    } else if (error.name && error.message) {
        detailedMessage += ` Details: ${error.name} - ${error.message}`;
        if ((error as any).code) { 
            detailedMessage += ` (Code: ${(error as any).code})`;
        }
    } else {
        detailedMessage += ` Unexpected error: ${String(error)}`;
    }
    return NextResponse.json({ error: detailedMessage, diagnostic: {name: error.name, message: error.message, code: error.code } }, { status: 500 });
  }
}

