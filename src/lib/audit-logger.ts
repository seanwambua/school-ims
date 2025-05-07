
import logger from '@/lib/logger'; // Import the Winston logger
import type { AuditLogActionType, AuditLogStatus } from '@/lib/types';

// Mock user for now, replace with actual user context when auth is implemented
const MOCK_USER = "Admin User"; 

/**
 * Logs an audit event using Winston.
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
  const logMeta: Record<string, any> = {
    action,
    user,
    targetId,
    details, // Keep details directly in message for console, but also in meta for structured file log
  };

  if (previousState && Object.keys(previousState).length > 0) {
    logMeta.previousState = previousState;
  }
  if (newState && Object.keys(newState).length > 0) {
    logMeta.newState = newState;
  }

  const message = `${details} (User: ${user}, Action: ${action}${targetId ? `, Target: ${targetId}` : ''})`;

  switch (status) {
    case 'success':
      logger.info(message, logMeta);
      break;
    case 'failure':
      logger.error(message, logMeta);
      break;
    case 'pending':
      logger.warn(message, logMeta); // Winston uses 'warn' for pending-like states
      break;
    case 'info':
    default:
      logger.info(message, logMeta);
      break;
  }
}
