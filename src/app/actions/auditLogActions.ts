'use server';

import clientPromise from '@/lib/mongodb';
import type { AuditLogEntry, AuditLogActionType, AuditLogStatus } from '@/lib/types';
import { generateId } from '@/lib/utils';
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
    const db = client.db(); // Use default DB from MONGODB_URI or specify one e.g., client.db("schoolflow")
    const collection = db.collection<Omit<AuditLogEntryFromDB, '_id'>>('audit_logs');

    const newEntry = {
      ...entryData,
      timestamp: entryData.timestampValue, // Already a Date object
    };
    // remove timestampValue as it's not part of the schema to be inserted
    delete (newEntry as any).timestampValue;


    const result = await collection.insertOne(newEntry);
    
    return {
      ...newEntry,
      id: result.insertedId.toHexString(), // Convert ObjectId to string for frontend
    };
  } catch (error) {
    console.error('Error adding audit log entry to MongoDB:', error);
    throw new Error('Failed to add audit log entry.');
  }
}

export async function getAuditLogEntriesAction(
  params: GetAuditLogEntriesParams = {}
): Promise<{ logs: AuditLogEntry[], totalCount: number }> {
  const { page = 1, limit = 50, filters = {}, sort = { field: 'timestamp', direction: 'desc' } } = params;
  try {
    const client = await clientPromise;
    const db = client.db();
    const collection = db.collection<AuditLogEntryFromDB>('audit_logs');

    const query: any = {};
    if (filters.action) query.action = filters.action;
    if (filters.user) query.user = { $regex: filters.user, $options: 'i' };
    if (filters.status) query.status = filters.status;
    if (filters.startDate || filters.endDate) {
      query.timestamp = {};
      if (filters.startDate) query.timestamp.$gte = filters.startDate;
      if (filters.endDate) query.timestamp.$lte = filters.endDate;
    }
    if (filters.searchTerm) {
      query.$or = [
        { details: { $regex: filters.searchTerm, $options: 'i' } },
        { targetId: { $regex: filters.searchTerm, $options: 'i' } },
        { user: { $regex: filters.searchTerm, $options: 'i' } },
      ];
    }

    const sortOptions: any = {};
    sortOptions[sort.field] = sort.direction === 'asc' ? 1 : -1;

    const skip = (page - 1) * limit;

    const logsFromDb = await collection.find(query).sort(sortOptions).skip(skip).limit(limit).toArray();
    const totalCount = await collection.countDocuments(query);
    
    const logs = logsFromDb.map(log => ({
      ...log,
      id: log._id.toHexString(),
      timestamp: log.timestamp, // Already a Date object
    }));

    return { logs, totalCount };
  } catch (error) {
    console.error('Error fetching audit log entries from MongoDB:', error);
    throw new Error('Failed to fetch audit log entries.');
  }
}
