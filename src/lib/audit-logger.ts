
import type { AuditLogActionType, AuditLogStatus } from '@/lib/types';

// Mock user for now, replace with actual user context when auth is implemented
const MOCK_USER = "Admin User"; 

/**
 * Logs an audit event using console.
 * @param action The type of action performed.
 * @param details A human-readable description of the event.
 * @param status The status of the action (success, failure, info, pending).
 * @param user The user who performed the action (defaults to MOCK_USER).
 * @param targetId Optional ID of the entity being acted upon.
 * @param previousState Optional previous state for update actions.
 * @param newState Optional new state for update actions.
 */
export function logAuditEvent(
  action: AuditLogActionType,
  details: string,
  status: AuditLogStatus = 'info',
  user: string = MOCK_USER,
  targetId?: string,
  previousState?: Record<string, any> | any[], // Allow arrays for batch IDs
  newState?: Record<string, any> | any[] // Allow arrays for batch values
): void {
  const logEntry: Record<string, any> = {
    timestamp: new Date().toISOString(),
    action,
    user,
    details,
    status,
  };

  if (targetId) {
    logEntry.targetId = targetId;
  }

  // Ensure previousState and newState are stringified if they are objects/arrays
  if (previousState && (typeof previousState === 'object' || Array.isArray(previousState))) {
    try {
      logEntry.previousState = JSON.parse(JSON.stringify(previousState)); // Deep clone and handle complex objects
    } catch (e) {
      logEntry.previousState = "Error serializing previousState";
    }
  } else if (previousState !== undefined) {
     logEntry.previousState = previousState;
  }


  if (newState && (typeof newState === 'object' || Array.isArray(newState))) {
     try {
      logEntry.newState = JSON.parse(JSON.stringify(newState)); // Deep clone
    } catch (e) {
      logEntry.newState = "Error serializing newState";
    }
  } else if (newState !== undefined) {
    logEntry.newState = newState;
  }


  const message = `[AUDIT] ${logEntry.timestamp} | ${status.toUpperCase()} | User: ${user} | Action: ${action} | Details: ${details}${targetId ? ` | Target: ${targetId}` : ''}`;

  // Prepare an object to log that's more structured than just the message
  const logObject = {
    messageOnly: message, // Keep the original concise message
    fullEntry: logEntry // Include the detailed entry object
  };

  switch (status) {
    case 'success':
      console.info(logObject.messageOnly, logObject.fullEntry);
      break;
    case 'failure':
      console.error(logObject.messageOnly, logObject.fullEntry);
      break;
    case 'pending':
      console.warn(logObject.messageOnly, logObject.fullEntry); 
      break;
    case 'info':
    default:
      console.log(logObject.messageOnly, logObject.fullEntry); // Use console.log for info
      break;
  }
}

