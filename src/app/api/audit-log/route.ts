
import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import type { AuditLogEntry as PrismaAuditLogEntry } from '@prisma/client';

// GET all audit log entries
export async function GET(request: NextRequest) {
  try {
    const logs = await prisma.auditLogEntry.findMany({
      orderBy: {
        timestamp: 'desc', // Order by timestamp descending
      },
      take: 500, // Limit the number of logs fetched for performance
    });
    return NextResponse.json(logs);
  } catch (error: any) {
    let errorMessage = 'Failed to fetch audit log entries.';
    let statusCode = 500;
    let errorDetails = error.message;

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      errorDetails = `Prisma Error Code: ${error.code}. ${error.message}`;
      if (error.code === 'P2021' || error.code === 'P2022') { // Table or column not found
        errorMessage = `Database schema error: The 'AuditLogEntry' table or a required column might be missing. Please ensure migrations are up to date.`;
        statusCode = 503; // Service Unavailable (indicates a server-side setup issue)
      } else {
        errorMessage = `Database query error while fetching audit logs.`;
      }
      console.error(`Prisma KnownRequestError fetching audit logs: Code ${error.code}`, error);
    } else if (error instanceof Prisma.PrismaClientInitializationError) {
      errorMessage = `Database connection failed. Cannot fetch audit logs. Check DATABASE_URL and NeonDB/Prisma setup.`;
      errorDetails = error.message;
      console.error('Prisma ClientInitializationError fetching audit logs:', error);
      statusCode = 503;
    } else {
      console.error('API Error fetching audit logs (Non-Prisma):', error);
    }
    return NextResponse.json({ message: errorMessage, details: errorDetails }, { status: statusCode });
  }
}

// POST a new audit log entry
export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as Omit<PrismaAuditLogEntry, 'id' | 'timestamp' | 'createdAt' | 'updatedAt'> & { timestampValue?: string }; // timestampValue for flexibility

    const {
      action,
      user, // This should be a user identifier like Clerk ID or email
      details,
      status,
      targetId,
      previousState,
      newState,
      userIdClerk,
      timestampValue // If provided, use it; otherwise, Prisma defaults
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
        timestamp: timestampValue ? new Date(timestampValue) : new Date(), // Allow overriding timestamp if needed for imported logs
      },
    });
    return NextResponse.json(newEntry, { status: 201 });
  } catch (error: any) {
    let errorMessage = 'Failed to create audit log entry.';
    let statusCode = 500;
    let errorDetails = error.message;

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
         errorDetails = `Prisma Error Code: ${error.code}. ${error.message}`;
         errorMessage = `Database error creating audit log.`;
         console.error(`Prisma KnownRequestError creating audit log: Code ${error.code}`, error);
    } else if (error instanceof Prisma.PrismaClientInitializationError) {
        errorMessage = `Database connection failed. Cannot create audit log.`;
        errorDetails = error.message;
        console.error('Prisma ClientInitializationError creating audit log:', error);
        statusCode = 503;
    } else {
        console.error('API Error creating audit log (Non-Prisma):', error);
    }
    return NextResponse.json({ message: errorMessage, details: errorDetails }, { status: statusCode });
  }
}

// DELETE all audit log entries (use with caution)
export async function DELETE(request: NextRequest) {
  // Protect this endpoint properly in a real application (e.g., admin-only)
  try {
    await prisma.auditLogEntry.deleteMany({});
    return NextResponse.json({ message: 'All audit logs deleted successfully.' });
  } catch (error: any) {
    let errorMessage = 'Failed to delete audit logs.';
    let statusCode = 500;
    let errorDetails = error.message;

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
         errorDetails = `Prisma Error Code: ${error.code}. ${error.message}`;
         errorMessage = `Database error deleting audit logs.`;
    } else if (error instanceof Prisma.PrismaClientInitializationError) {
        errorMessage = `Database connection failed. Cannot delete audit logs.`;
        errorDetails = error.message;
        statusCode = 503;
    }
    console.error('API Error deleting audit logs:', error);
    return NextResponse.json({ message: errorMessage, details: errorDetails }, { status: statusCode });
  }
}
