
import { useAuditLogStore } from '@/lib/store/audit-log-store';
import type { AuditLogActionType, AuditLogStatus, AuditLogEntry } from '@/lib/types';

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
    const logData: Omit<AuditLogEntry, 'id' | 'timestamp'> = {
      action,
      details,
      user,
      status,
      targetId,
      previousState,
      newState,
    };
    
    // Ensure addLogEntry is called safely
    const addLogFn = useAuditLogStore.getState().addLogEntry;
    if (typeof addLogFn === 'function') {
      addLogFn(logData);
    } else {
      console.error("Audit log function not available on the store.", logData);
    }

  } catch (error: any) {
    console.error("Failed to log audit event:", error, { 
      originalAction: action, 
      originalDetails: details, 
      originalStatus: status, 
      originalUser: user,
      errorMessage: error.message 
    });
    // Optionally, log this failure to an external monitoring service if critical
    // For now, we try to log the failure to log, but very carefully to avoid loops
    try {
        const addLogFn = useAuditLogStore.getState().addLogEntry;
        if (typeof addLogFn === 'function') {
            addLogFn({
                action: 'API_ERROR', // Or a new 'LOGGING_FAILURE' type
                details: `Failed to log audit event: ${action} - ${details.substring(0,100)}. Error: ${error.message ? String(error.message).substring(0,100) : 'Unknown error'}`,
                user: 'System',
                status: 'failure',
                targetId: 'audit-log-system',
            });
        }
    } catch (nestedError) {
        console.error("Double fault: Failed to log audit logging failure.", nestedError);
    }
  }
}

