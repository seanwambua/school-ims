
import type { AuditLogActionType, AuditLogStatus, AuditLogEntry as AuditLogEntryTypeFromLib } from '@/lib/types';
import { useUser } from '@clerk/nextjs';
import { useEffect, useState } from 'react';

// Payload structure for sending to API
interface AuditLogPayloadForAPI {
  timestampValue: string; // ISO string
  action: AuditLogActionType;
  user: string; // Combined user identifier (email, userId, or default)
  details: string;
  status: AuditLogStatus;
  targetId?: string;
  previousState?: Record<string, any> | any[];
  newState?: Record<string, any> | any[];
}

export interface UserContext {
  email?: string | null;
  userId?: string | null;
  displayName?: string | null; // Added for a more descriptive user log identifier
}

interface LogAuditEventParams {
  action: AuditLogActionType;
  details: string;
  status?: AuditLogStatus;
  userContext?: UserContext | null; // User identity now passed in directly
  targetId?: string;
  previousState?: Record<string, any> | any[];
  newState?: Record<string, any> | any[];
}


// Custom hook to get user identity (client-side only)
export const useCurrentUserIdentity = (): UserContext => {
  const { user, isLoaded } = useUser();
  const [userIdentity, setUserIdentity] = useState<UserContext>({
    email: null,
    userId: null,
    displayName: null,
  });

  useEffect(() => {
    if (isLoaded && user) {
      setUserIdentity({
        email: user.primaryEmailAddress?.emailAddress || null,
        userId: user.id,
        displayName: user.fullName || user.primaryEmailAddress?.emailAddress || user.id || "User",
      });
    } else if (isLoaded && !user) {
      // Handle case where user is definitely not loaded (e.g., logged out)
      setUserIdentity({ email: "Guest/Unknown", userId: null, displayName: "Guest/Unknown" });
    }
    // If !isLoaded, we wait for user data.
  }, [user, isLoaded]);

  return userIdentity;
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
  // Logging is now disabled. Return immediately.
  return;

  // The original logging logic below will be effectively skipped.
  // const userLogIdentifier = userContext?.displayName || userContext?.email || userContext?.userId || "System/Unknown";

  // const logEntryPayloadForAPI: AuditLogPayloadForAPI = {
  //   timestampValue: new Date().toISOString(),
  //   action,
  //   user: userLogIdentifier,
  //   details,
  //   status,
  //   targetId,
  //   previousState,
  //   newState,
  // };

  // try {
  //   const response = await fetch('/api/audit-log', {
  //     method: 'POST',
  //     headers: {
  //       'Content-Type': 'application/json',
  //     },
  //     body: JSON.stringify(logEntryPayloadForAPI),
  //   });

  //   const consoleMessage = `[AUDIT] ${logEntryPayloadForAPI.timestampValue} | ${status.toUpperCase()} | User: ${userLogIdentifier} | Action: ${action} | Details: ${details}${targetId ? ` | Target: ${targetId}` : ''}`;
  //   const logObjectForConsole = {
  //     messageOnly: consoleMessage,
  //     fullEntryDataSent: logEntryPayloadForAPI
  //   };

  //   if (!response.ok) {
  //     const errorData = await response.json().catch(() => ({
  //       error: 'Failed to parse error response from audit log API.'
  //     }));
  //     console.error(`Error saving audit log (API Error ${response.status}): ${errorData.error || 'Unknown error'}`, logObjectForConsole);
  //     return; 
  //   }
    
  //   // Client-side console logging based on status
  //   if (typeof window !== 'undefined') { 
  //       switch (status) {
  //           case 'success':
  //           console.info(logObjectForConsole.messageOnly, logObjectForConsole.fullEntryDataSent);
  //           break;
  //           case 'failure':
  //           console.error(logObjectForConsole.messageOnly, logObjectForConsole.fullEntryDataSent);
  //           break;
  //           case 'pending':
  //           console.warn(logObjectForConsole.messageOnly, logObjectForConsole.fullEntryDataSent);
  //           break;
  //           case 'info':
  //           default:
  //           console.log(logObjectForConsole.messageOnly, logObjectForConsole.fullEntryDataSent);
  //           break;
  //       }
  //   }

  // } catch (error) {
  //   console.error("Failed to send audit log to API (Network/Fetch Error):", error, { payloadAttempted: logEntryPayloadForAPI });
  // }
}

