
import { create } from 'zustand';
import type { AuditLogEntry as PrismaAuditLogEntry } from '@prisma/client';
import type { AuditLogEntry } from '@/lib/types';
import { processApiAuditLogEntry } from '../api/apiUtils';


interface AuditLogState {
  logs: AuditLogEntry[];
  totalLogCount: number;
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;

  fetchLogs: (filters?: any) => Promise<void>; // Allow filters
  addLogEntry: (entryData: Omit<PrismaAuditLogEntry, 'id' | 'timestamp' | 'createdAt' | 'updatedAt' | 'user'> & { user: string }) => Promise<AuditLogEntry | null>; // Match API payload
  clearLogs: () => Promise<boolean>; // Potentially API call
  setLogs: (logs: PrismaAuditLogEntry[]) => void;
}


export const useAuditLogStore = create<AuditLogState>(
    (set, get) => ({
      logs: [],
      totalLogCount: 0,
      isLoading: false,
      error: null,
      lastUpdated: null,

      fetchLogs: async (filters = {}) => {
        set({ isLoading: true, error: null });
        try {
          const queryParams = new URLSearchParams(filters).toString();
          const response = await fetch(`/api/audit-log${queryParams ? `?${queryParams}` : ''}`);
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Failed to fetch audit logs' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
          }
          const data = await response.json();
          set({
            logs: data.map(processApiAuditLogEntry).sort((a: AuditLogEntry, b: AuditLogEntry) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
            totalLogCount: data.length, // Assuming API sends all or we adjust for pagination later
            isLoading: false,
            lastUpdated: new Date()
          });
        } catch (error: any) {
          console.error("Failed to fetch audit logs:", error);
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
        }
      },

      addLogEntry: async (entryData) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch('/api/audit-log', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(entryData),
          });
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Failed to add audit log entry' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
          }
          const newEntry = await response.json();
          const processedNewEntry = processApiAuditLogEntry(newEntry);
          set((state) => ({
            logs: [processedNewEntry, ...state.logs].slice(0, 500).sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()), // Keep a reasonable limit in client store
            totalLogCount: state.totalLogCount + 1,
            isLoading: false,
            lastUpdated: new Date(),
          }));
          return processedNewEntry;
        } catch (error: any) {
          console.error("Failed to add audit log entry:", error);
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
          return null;
        }
      },
      clearLogs: async () => {
        // This should ideally be an API call to clear logs on the server if they are persisted there.
        // For a client-only store or if API doesn't support clearing, this is fine.
        // Example if there was a DELETE /api/audit-log endpoint:
        /*
        set({ isLoading: true, error: null });
        try {
          const response = await fetch('/api/audit-log', { method: 'DELETE' });
          if (!response.ok) throw new Error('Failed to clear audit logs');
          set({ logs: [], totalLogCount: 0, isLoading: false, lastUpdated: new Date() });
          return true;
        } catch (error: any) {
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
          return false;
        }
        */
        set({ logs: [], totalLogCount: 0, lastUpdated: new Date() });
        return true;
      },
      setLogs: (logs) => set({
        logs: logs.map(processApiAuditLogEntry).sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
        totalLogCount: logs.length,
        isLoading: false,
        error: null,
        lastUpdated: new Date()
      }),
    })
);

if (typeof window !== 'undefined') {
  useAuditLogStore.getState().fetchLogs();
}

    