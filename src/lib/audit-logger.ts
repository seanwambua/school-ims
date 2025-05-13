import type { AuditLogActionType, AuditLogStatus, AuditLogEntry } from '@/lib/types';

// Mock user for now, replace with actual user context when auth is implemented
const MOCK_USER = "Admin User"; 

export async function logAuditEvent(
  action: AuditLogActionType,
  details: string,
  status: AuditLogStatus = 'info',
  user: string = MOCK_USER,
  targetId?: string,
  previousState?: Record<string, any> | any[], 
  newState?: Record<string, any> | any[] 
): Promise<void> {
  const logEntryPayload = {
    timestampValue: new Date().toISOString(), // Send as ISO string
    action,
    user,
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
      throw new Error(`API Error (${response.status}): ${errorData.error || 'Unknown error saving audit log'}`);
    }
    
    // Console logging for local development visibility
    const consoleMessage = `[AUDIT] ${logEntryPayload.timestampValue} | ${status.toUpperCase()} | User: ${user} | Action: ${action} | Details: ${details}${targetId ? ` | Target: ${targetId}` : ''}`;
    const logObjectForConsole = { messageOnly: consoleMessage, fullEntryDataSent: logEntryPayload };

    switch (status) {
      case 'success': console.info(logObjectForConsole.messageOnly, logObjectForConsole.fullEntryDataSent); break;
      case 'failure': console.error(logObjectForConsole.messageOnly, logObjectForConsole.fullEntryDataSent); break;
      case 'pending': console.warn(logObjectForConsole.messageOnly, logObjectForConsole.fullEntryDataSent); break;
      case 'info': default: console.log(logObjectForConsole.messageOnly, logObjectForConsole.fullEntryDataSent); break;
    }

  } catch (error) {
    console.error("Failed to send audit log to API:", error);
    // Fallback or further error handling if API save fails
  }
}