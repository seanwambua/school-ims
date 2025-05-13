import type { AuditLogActionType, AuditLogStatus, AuditLogEntry } from '@/lib/types';
import { addAuditLogEntryAction } from '@/app/actions/auditLogActions';
// import { generateId } from '@/lib/utils'; // generateId is handled by MongoDB now

// Mock user for now, replace with actual user context when auth is implemented
const MOCK_USER = "Admin User"; 

/**
 * Logs an audit event. It now sends the log entry to a server action to be saved in MongoDB.
 * @param action The type of action performed.
 * @param details A human-readable description of the event.
 * @param status The status of the action (success, failure, info, pending).
 * @param user The user who performed the action (defaults to MOCK_USER).
 * @param targetId Optional ID of the entity being acted upon.
 * @param previousState Optional previous state for update actions.
 * @param newState Optional new state for update actions.
 */
export async function logAuditEvent(
  action: AuditLogActionType,
  details: string,
  status: AuditLogStatus = 'info',
  user: string = MOCK_USER,
  targetId?: string,
  previousState?: Record<string, any> | any[], 
  newState?: Record<string, any> | any[] 
): Promise<void> {
  const newLogEntry: Omit<AuditLogEntry, 'id' | 'timestamp'> & { timestampValue: Date } = {
    timestampValue: new Date(), // Server action will convert this to Date object
    action,
    user,
    details,
    status,
  };

  if (targetId) {
    newLogEntry.targetId = targetId;
  }
  if (previousState !== undefined) {
    newLogEntry.previousState = previousState;
  }
  if (newState !== undefined) {
    newLogEntry.newState = newState;
  }

  try {
    await addAuditLogEntryAction(newLogEntry);
    // Console logging can still be useful for local development visibility
    const consoleMessage = `[AUDIT] ${newLogEntry.timestampValue.toISOString()} | ${status.toUpperCase()} | User: ${user} | Action: ${action} | Details: ${details}${targetId ? ` | Target: ${targetId}` : ''}`;
    
    const logObjectForConsole = {
      messageOnly: consoleMessage, 
      fullEntryDataSent: newLogEntry 
    };

    switch (status) {
      case 'success': console.info(logObjectForConsole.messageOnly, logObjectForConsole.fullEntryDataSent); break;
      case 'failure': console.error(logObjectForConsole.messageOnly, logObjectForConsole.fullEntryDataSent); break;
      case 'pending': console.warn(logObjectForConsole.messageOnly, logObjectForConsole.fullEntryDataSent); break;
      case 'info': default: console.log(logObjectForConsole.messageOnly, logObjectForConsole.fullEntryDataSent); break;
    }

  } catch (error) {
    console.error("Failed to save audit log to MongoDB:", error);
    // Fallback or further error handling if DB save fails (e.g., local log, retry mechanism)
  }
}