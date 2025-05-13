
import { create } from 'zustand';
import type { AuditLogEntry, AuditLogActionType, AuditLogStatus } from '@/lib/types';
import { getAuditLogEntriesAction, type AuditLogEntryFromDB } from '@/app/actions/auditLogActions';

interface AuditLogState {
  logs: AuditLogEntry[];
  totalLogCount: number;
  isLoading: boolean;
  error: string | null;
  fetchLogs: (params?: { page?: number; limit?: number; filters?: any; sort?: any }) => Promise<void>;
  clearLogs: () => void; 
}

// No initial mock data here, will be fetched from DB
export const useAuditLogStore = create<AuditLogState>((set, get) => ({
  logs: [],
  totalLogCount: 0,
  isLoading: false,
  error: null,

  fetchLogs: async (params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const { logs: fetchedLogs, totalCount } = await getAuditLogEntriesAction(params);
      // Ensure timestamps are Date objects if they aren't already
      const processedLogs = fetchedLogs.map(log => ({
        ...log,
        timestamp: new Date(log.timestamp), 
      }));
      set({ logs: processedLogs, totalLogCount: totalCount, isLoading: false });
    } catch (err: any) {
      console.error("Failed to fetch audit logs from server action", err);
      set({ error: err.message || 'Failed to fetch audit logs', isLoading: false, logs: [], totalLogCount: 0 });
    }
  },
  clearLogs: () => {
    set({ logs: [], totalLogCount: 0 });
  }
}));
