'use server';

import clientPromise, { dbName } from '@/lib/mongodb'; // Import dbName
import type { AuditLogEntry, AuditLogActionType, AuditLogStatus } from '@/lib/types';
import { ObjectId } from 'mongodb';


interface AuditLogFilter {
  action?: AuditLogActionType;
  user?: string;
  status?: AuditLogStatus;
  searchTerm?: string;
  startDate?: Date;
  endDate?: Date;
}

interface AuditLogSort {
  field: keyof AuditLogEntry | '_id';
  direction: 'asc' | 'desc';
}

interface GetAuditLogEntriesParams {
  page?: number;
  limit?: number;
  filters?: AuditLogFilter;
  sort?: AuditLogSort;
}

export interface AuditLogEntryFromDB extends Omit<AuditLogEntry, 'id' | 'timestamp'> {
  _id: ObjectId;
  timestamp: Date;
}


export async function addAuditLogEntryAction(
  entryData: Omit<AuditLogEntry, 'id' | 'timestamp'> & { timestampValue: Date }
): Promise<AuditLogEntry> {
  try {
    const client = await clientPromise;
    const db = client.db(dbName); 
    const collection = db.collection<Omit<AuditLogEntryFromDB, '_id'>>('audit_logs');

    const newEntry = {
      ...entryData,
      timestamp: entryData.timestampValue, 
    };
    
    // Remove timestampValue as it's not part of the DB schema for this collection
    const { timestampValue, ...dbEntry } = newEntry as any;


    const result = await collection.insertOne(dbEntry);
    
    return {
      ...dbEntry,
      id: result.insertedId.toHexString(), 
    };
  } catch (error: any) {
    console.error('Error adding audit log entry to MongoDB:', error);
    let detailedMessage = 'Failed to add audit log entry.';
    if (error.name && error.message) {
        detailedMessage += ` MongoDB Error (${error.name}): ${error.message}`;
    } else {
        detailedMessage += ` Unexpected error: ${String(error)}`;
    }
    console.error('Full error object during audit log add:', error);
    throw new Error(detailedMessage);
  }
}

export async function getAuditLogEntriesAction(
  params: GetAuditLogEntriesParams = {}
): Promise<{ logs: AuditLogEntry[], totalCount: number }> {
  const { page = 1, limit = 50, filters = {}, sort = { field: 'timestamp', direction: 'desc' } } = params;
  try {
    const client = await clientPromise;
    const db = client.db(dbName); 
    const collection = db.collection<AuditLogEntryFromDB>('audit_logs');

    const query: any = {};
    if (filters.action && filters.action !== 'all') query.action = filters.action;
    if (filters.user) query.user = { $regex: filters.user, $options: 'i' };
    if (filters.status && filters.status !== 'all') query.status = filters.status;
    
    if (filters.startDate || filters.endDate) {
      query.timestamp = {};
      if (filters.startDate) query.timestamp.$gte = new Date(filters.startDate);
      if (filters.endDate) {
        const endDate = new Date(filters.endDate);
        endDate.setHours(23, 59, 59, 999); // Set to end of day
        query.timestamp.$lte = endDate;
      }
    }
    if (filters.searchTerm) {
      const searchRegex = { $regex: filters.searchTerm, $options: 'i' };
      query.$or = [
        { details: searchRegex },
        { targetId: searchRegex },
        { user: searchRegex },
        { action: searchRegex }, 
        { status: searchRegex },
      ];
    }

    const sortOptions: any = {};
    sortOptions[sort.field === 'id' ? '_id' : sort.field] = sort.direction === 'asc' ? 1 : -1;


    const skip = (page - 1) * limit;

    const logsFromDb = await collection.find(query).sort(sortOptions).skip(skip).limit(limit).toArray();
    const totalCount = await collection.countDocuments(query);
    
    const logs = logsFromDb.map(log => ({
      // Spread all properties from log, then explicitly overwrite id and timestamp
      // This ensures all fields from AuditLogEntryFromDB are carried over if they match AuditLogEntry
      ...(log as Omit<AuditLogEntryFromDB, '_id' | 'timestamp'>), 
      id: log._id.toHexString(),
      timestamp: new Date(log.timestamp), // Ensure it's a Date object
    }));

    return { logs, totalCount };
  } catch (error: any) {
    let detailedMessage = 'Failed to fetch audit log entries.';
    // Check for common MongoDB error properties
    if (error.name && error.message) { // Standard Error object, or MongoDB errors often have these
        detailedMessage += ` Details: ${error.name} - ${error.message}`;
        if (error.code) { // MongoDB specific error code
            detailedMessage += ` (Code: ${error.code})`;
        }
        if (process.env.NODE_ENV === 'development' && error.stack) {
            console.error('Error stack for audit log fetch:', error.stack);
        }
    } else {
        detailedMessage += ` Unexpected error: ${String(error)}`;
    }
    console.error('Full error object during audit log fetch:', error); // Log the full error object for server-side inspection
    throw new Error(detailedMessage); // Re-throw with more details for client/server boundary
  }
}