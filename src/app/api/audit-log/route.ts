
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import type { AuditLogEntry as PrismaAuditLogEntry } from '@prisma/client';

// GET all audit log entries
export async function GET(request: NextRequest) {
  if (!process.env.DATABASE_URL || !process.env.DATABASE_URL.startsWith('postgresql://')) {
    console.error("FATAL: DATABASE_URL for PostgreSQL is not set or is not a PostgreSQL URL in .env for /api/audit-log GET");
    return NextResponse.json({ message: 'Database connection string is misconfigured. Please check server environment.' }, { status: 503 });
  }
  try {
    const logs = await prisma.auditLogEntry.findMany({
      orderBy: {
        timestamp: 'desc',
      },
      take: 500, // Limiting to 500 for now
    });
    return NextResponse.json(logs);
  } catch (error: any) {
    let errorMessage = 'Failed to fetch audit log entries.';
    let statusCode = 500;
    let errorDetails = error.message;

    if (error instanceof Prisma.PrismaClientInitializationError) {
      errorMessage = `Database connection failed. Cannot fetch audit logs. Check DATABASE_URL and NeonDB/Prisma setup. Details: ${error.message}`;
      errorDetails = `PrismaClientInitializationError: ${error.message}. Error Code: ${error.errorCode}. Check your DATABASE_URL, NeonDB instance status, and IP allow lists.`;
      console.error('Prisma ClientInitializationError fetching audit logs:', errorDetails, error);
      statusCode = 503; // Service Unavailable
    } else if (error instanceof Prisma.PrismaClientKnownRequestError) {
      errorDetails = `Prisma Error Code: ${error.code}. ${error.message}`;
      if (error.code === 'P2021' || error.code === 'P2022') { // Table or column does not exist
        errorMessage = `Database schema error: The 'AuditLogEntry' table or a required column might be missing. Please ensure migrations are up to date.`;
        statusCode = 503;
      } else {
        errorMessage = `Database query error while fetching audit logs.`;
      }
      console.error(`Prisma KnownRequestError fetching audit logs: Code ${error.code}`, error);
    } else {
      console.error('API Error fetching audit logs (Non-Prisma):', error);
    }
    return NextResponse.json({ message: errorMessage, details: errorDetails }, { status: statusCode });
  }
}

// POST a new audit log entry
export async function POST(request: NextRequest) {
  if (!process.env.DATABASE_URL || !process.env.DATABASE_URL.startsWith('postgresql://')) {
    console.error("FATAL: DATABASE_URL for PostgreSQL is not set or is not a PostgreSQL URL in .env for /api/audit-log POST");
    return NextResponse.json({ message: 'Database connection string is misconfigured. Please check server environment.' }, { status: 503 });
  }
  try {
    const body = await request.json() as Omit<PrismaAuditLogEntry, 'id' | 'timestamp' | 'createdAt' | 'updatedAt'> & { timestampValue?: string };

    const {
      action,
      user,
      details,
      status,
      targetId,
      previousState,
      newState,
      userIdClerk,
      timestampValue
    } = body;

    if (!action || !user || !details || !status) {
      return NextResponse.json({ message: 'Missing required fields for audit log entry (action, user, details, status).' }, { status: 400 });
    }

    const newEntry = await prisma.auditLogEntry.create({
      data: {
        action,
        user,
        details,
        status,
        targetId: targetId || null,
        previousState: previousState || Prisma.JsonNull,
        newState: newState || Prisma.JsonNull,
        userIdClerk: userIdClerk || null,
        timestamp: timestampValue ? new Date(timestampValue) : new Date(),
      },
    });
    return NextResponse.json(newEntry, { status: 201 });
  } catch (error: any) {
    let errorMessage = 'Failed to create audit log entry.';
    let statusCode = 500;
    let errorDetails = error.message;

    if (error instanceof Prisma.PrismaClientInitializationError) {
      errorMessage = `Database connection failed. Cannot create audit log. Check DATABASE_URL and NeonDB/Prisma setup. Details: ${error.message}`;
      errorDetails = `PrismaClientInitializationError: ${error.message}. Error Code: ${error.errorCode}.`;
      console.error('Prisma ClientInitializationError creating audit log:', errorDetails, error);
      statusCode = 503;
    } else if (error instanceof Prisma.PrismaClientKnownRequestError) {
         errorDetails = `Prisma Error Code: ${error.code}. ${error.message}`;
         errorMessage = `Database error creating audit log.`;
         console.error(`Prisma KnownRequestError creating audit log: Code ${error.code}`, error);
    } else {
        console.error('API Error creating audit log (Non-Prisma):', error);
    }
    return NextResponse.json({ message: errorMessage, details: errorDetails }, { status: statusCode });
  }
}

// DELETE all audit log entries (Not typically exposed publicly like this without auth)
export async function DELETE(request: NextRequest) {
  if (!process.env.DATABASE_URL || !process.env.DATABASE_URL.startsWith('postgresql://')) {
    console.error("FATAL: DATABASE_URL for PostgreSQL is not set or is not a PostgreSQL URL in .env for /api/audit-log DELETE");
    return NextResponse.json({ message: 'Database connection string is misconfigured. Please check server environment.' }, { status: 503 });
  }
  try {
    await prisma.auditLogEntry.deleteMany({});
    return NextResponse.json({ message: 'All audit logs deleted successfully.' });
  } catch (error: any) {
    let errorMessage = 'Failed to delete audit logs.';
    let statusCode = 500;
    let errorDetails = error.message;

     if (error instanceof Prisma.PrismaClientInitializationError) {
      errorMessage = `Database connection failed. Cannot delete audit logs. Check DATABASE_URL and NeonDB/Prisma setup. Details: ${error.message}`;
      errorDetails = `PrismaClientInitializationError: ${error.message}. Error Code: ${error.errorCode}.`;
      console.error('Prisma ClientInitializationError deleting audit logs:', errorDetails, error);
      statusCode = 503;
    } else if (error instanceof Prisma.PrismaClientKnownRequestError) {
         errorDetails = `Prisma Error Code: ${error.code}. ${error.message}`;
         errorMessage = `Database error deleting audit logs.`;
         console.error(`Prisma KnownRequestError deleting audit logs: Code ${error.code}`, error);
    } else {
        console.error('API Error deleting audit logs (Non-Prisma):', error);
    }
    return NextResponse.json({ message: errorMessage, details: errorDetails }, { status: statusCode });
  }
}
