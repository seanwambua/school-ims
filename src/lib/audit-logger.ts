
import type { AuditLogActionType, AuditLogStatus, AuditLogEntry } from '@/lib/types';
// Clerk's useUser can only be used in client components.
// For server-side logging (e.g. in API routes), getAuth from @clerk/nextjs/server is used.
// This client-side logger will try to get user, but might fall back.

let clerkUserEmail: string | null | undefined = undefined;

// Attempt to get user info if in a client context where Clerk might be available
if (typeof window !== 'undefined') {
  try {
    // This is a simplified approach. In a real app, you'd likely have Clerk context available.
    // For now, we'll assume a global or easily accessible way to get user, or fallback.
    // This part is tricky without full Clerk client-side setup visible.
    // A more robust way would be to pass the user from the component calling logAuditEvent.
  } catch (e) {
    // Clerk not available or error fetching user
  }
}

const MOCK_USER = "Admin User"; // Fallback if Clerk user isn't available

export async function logAuditEvent(
  action: AuditLogActionType,
  details: string,
  status: AuditLogStatus = 'info',
  userFromContext?: string, // Allow passing user explicitly
  targetId?: string,
  previousState?: Record<string, any> | any[], 
  newState?: Record<string, any> | any[] 
): Promise<void> {
  
  const determinedUser = userFromContext || clerkUserEmail || MOCK_USER;

  const logEntryPayload = {
    timestampValue: new Date().toISOString(),
    action,
    user: determinedUser, // Use determined user
    details,
    status,
    targetId,
    previousState,
    newState,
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
      const errorData = await response.json().catch(() => ({ error: 'Failed to parse error response from audit log API.' }));
      throw new Error(\`API Error (\${response.status}): \${errorData.error || 'Unknown error saving audit log'}\`);
    }
    
    const consoleMessage = \`[AUDIT] \${logEntryPayload.timestampValue} | \${status.toUpperCase()} | User: \${determinedUser} | Action: \${action} | Details: \${details}\${targetId ? \` | Target: \${targetId}\` : ''}\`;
    const logObjectForConsole = { messageOnly: consoleMessage, fullEntryDataSent: logEntryPayload };

    switch (status) {
      case 'success': console.info(logObjectForConsole.messageOnly, logObjectForConsole.fullEntryDataSent); break;
      case 'failure': console.error(logObjectForConsole.messageOnly, logObjectForConsole.fullEntryDataSent); break;
      case 'pending': console.warn(logObjectForConsole.messageOnly, logObjectForConsole.fullEntryDataSent); break;
      case 'info': default: console.log(logObjectForConsole.messageOnly, logObjectForConsole.fullEntryDataSent); break;
    }

  } catch (error) {
    console.error("Failed to send audit log to API:", error);
  }
}
