import type { AuditLogActionType, AuditLogStatus, AuditLogEntry as AuditLogEntryTypeFromLib } from '@/lib/types';
import { useEffect, useState } from 'react';

// Payload structure for sending to API
interface AuditLogPayloadForAPI {
  timestamp: string; // ISO string
  action: AuditLogActionType;
  user: string; // Combined user identifier
  details: string;
  status: AuditLogStatus;
  targetId?: string;
  previousState?: Record<string, any> | any[];
  newState?: Record<string, any> | any[];
  userIdClerk?: string | null; // Keep for schema consistency, will be null
}

export interface UserContext {
  email?: string | null;
  userId?: string | null; // This used to be Clerk ID, now a general placeholder
  displayName?: string | null; 
}

interface LogAuditEventParams {
  action: AuditLogActionType;
  details: string;
  status?: AuditLogStatus;
  userContext?: UserContext | null; 
  targetId?: string;
  previousState?: Record<string, any> | any[];
  newState?: Record<string, any> | any[];
}

// Custom hook to get user identity (client-side only) - Now returns placeholder
export const useCurrentUserIdentity = (): UserContext => {
  return {
    email: "system@schoolflow.local", // Placeholder email
    userId: "system-user",            // Placeholder user ID
    displayName: "System User",      // Placeholder display name
  };
};

export async function logAuditEvent({
  action,
  details,
  status = 'info',
  userContext, 
  targetId,
  previousState,
  newState
}: LogAuditEventParams): Promise<void> {
  let effectiveUserContext = userContext;
  if (typeof window !== 'undefined' && !userContext) {
    // If no user context is explicitly passed on the client, use the placeholder.
    // This ensures 'user' field is always populated for the API.
    // eslint-disable-next-line react-hooks/rules-of-hooks 
    effectiveUserContext = useCurrentUserIdentity(); 
  }
  
  const userIdentifier = effectiveUserContext?.displayName || effectiveUserContext?.email || effectiveUserContext?.userId || 'System/Unknown';

  const logEntryPayload: AuditLogPayloadForAPI = {
    timestamp: new Date().toISOString(),
    action,
    user: userIdentifier,
    details,
    status,
    targetId: targetId || undefined,
    previousState: previousState || undefined,
    newState: newState || undefined,
    userIdClerk: null, // Explicitly null as Clerk is removed
  };

  try {
    const response = await fetch('/api/audit-log', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(logEntryPayload),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ 
        message: 'Failed to parse error response from audit log API.' 
      }));
      throw new Error(`API Error (${response.status}): ${errorData.message || 'Unknown error saving audit log'}`);
    }
    
    // Client-side console logging for immediate feedback during development
    if (typeof window !== 'undefined') {
        const consoleMessage = `[AUDIT] ${logEntryPayload.timestamp} | ${status.toUpperCase()} | User: ${userIdentifier} | Action: ${action} | Details: ${details}${targetId ? ` | Target: ${targetId}` : ''}`;
        const logObjectForConsole = { 
          messageOnly: consoleMessage, 
          fullEntryDataSent: logEntryPayload 
        };

        switch (status) {
          case 'success': 
            console.info(logObjectForConsole.messageOnly, logObjectForConsole.fullEntryDataSent); 
            break;
          case 'failure': 
            console.error(logObjectForConsole.messageOnly, logObjectForConsole.fullEntryDataSent); 
            break;
          case 'pending': 
            console.warn(logObjectForConsole.messageOnly, logObjectForConsole.fullEntryDataSent); 
            break;
          case 'info': 
          default: 
            console.log(logObjectForConsole.messageOnly, logObjectForConsole.fullEntryDataSent); 
            break;
        }
    }

  } catch (error) {
    console.error("Failed to send audit log to API:", error);
    // Do not re-throw if the audit log itself fails, to avoid breaking main app flow.
    // Consider a more robust retry or queuing mechanism for critical audit logs in production.
  }
}