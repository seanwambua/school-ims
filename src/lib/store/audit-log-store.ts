
import { create } from 'zustand';
import type { AuditLogEntry, AuditLogActionType, AuditLogStatus } from '@/lib/types';

interface AuditLogState {
  logs: AuditLogEntry[];
  totalLogCount: number;
  isLoading: boolean;
  error: string | null;
  fetchLogs: (params?: { page?: number; limit?: number; filters?: any; sort?: any }) => Promise<void>;
  clearLogs: () => void; 
}

export const useAuditLogStore = create<AuditLogState>((set, get) => ({
  logs: [],
  totalLogCount: 0,
  isLoading: false,
  error: null,

  fetchLogs: async (params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const queryParams = new URLSearchParams();
      if (params.page) queryParams.append('page', params.page.toString());
      if (params.limit) queryParams.append('limit', params.limit.toString());
      if (params.filters) {
        Object.entries(params.filters).forEach(([key, value]) => {
          if (value !== undefined && value !== null && String(value).trim() !== '') {
            queryParams.append(key, String(value));
          }
        });
      }
      if (params.sort) {
        queryParams.append('sortField', params.sort.field);
        queryParams.append('sortDirection', params.sort.direction);
      }

      const response = await fetch(`/api/audit-log?${queryParams.toString()}`);
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Failed to parse error from API' }));
        throw new Error(errorData.error || `API Error: ${response.status}`);
      }
      
      const { logs: fetchedLogs, totalCount } = await response.json();
      
      const processedLogs = fetchedLogs.map((log: AuditLogEntry) => ({
        ...log,
        timestamp: new Date(log.timestamp), 
      }));
      set({ logs: processedLogs, totalLogCount: totalCount, isLoading: false });
    } catch (err: any) {
      console.error("Failed to fetch audit logs from API", err);
      set({ error: err.message || 'Failed to fetch audit logs', isLoading: false, logs: [], totalLogCount: 0 });
    }
  },
  clearLogs: () => {
    set({ logs: [], totalLogCount: 0 });
  }
}));