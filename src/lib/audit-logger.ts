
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
  previousState?: Record<string, any>,
  newState?: Record<string, any>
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
  if (previousState && Object.keys(previousState).length > 0) {
    logEntry.previousState = previousState;
  }
  if (newState && Object.keys(newState).length > 0) {
    logEntry.newState = newState;
  }

  const message = `[AUDIT] ${logEntry.timestamp} | ${status.toUpperCase()} | User: ${user} | Action: ${action} | Details: ${details}${targetId ? ` | Target: ${targetId}` : ''}`;

  switch (status) {
    case 'success':
      console.info(message, logEntry);
      break;
    case 'failure':
      console.error(message, logEntry);
      break;
    case 'pending':
      console.warn(message, logEntry); 
      break;
    case 'info':
    default:
      console.log(message, logEntry); // Use console.log for info
      break;
  }
}
