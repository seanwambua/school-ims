
import { useAuditLogStore } from '@/lib/store/audit-log-store';
import type { AuditLogActionType, AuditLogStatus } from '@/lib/types';

// Mock user for now, replace with actual user context when auth is implemented
const MOCK_USER = "Admin User"; 

/**
 * Logs an audit event to the audit log store.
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
  status: AuditLogStatus = 'info', // Default to info if not specified as success/failure
  user: string = MOCK_USER,
  targetId?: string,
  previousState?: Record<string, any>,
  newState?: Record<string, any>
): void {
  try {
    useAuditLogStore.getState().addLogEntry({
      action,
      details,
      user,
      status,
      targetId,
      previousState,
      newState,
    });
  } catch (error) {
    console.error("Failed to log audit event:", error, { action, details, status, user });
    // Optionally, log this failure to an external monitoring service if critical
  }
}
