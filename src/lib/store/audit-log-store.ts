
import { create } from 'zustand';
import type { AuditLogEntry, AuditLogActionType, AuditLogStatus } from '@/lib/types';

interface AuditLogState {
  logs: AuditLogEntry[];
  totalLogCount: number;
  isLoading: boolean;
  error: string | null;
  // Removed fetchLogs as it relied on MongoDB backend
  // fetchLogs: (params?: { page?: number; limit?: number; filters?: any; sort?: any }) => Promise<void>;
  addLogEntry: (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => void; // For local logging
  clearLogs: () => void; 
}

export const useAuditLogStore = create<AuditLogState>((set, get) => ({
  logs: [],
  totalLogCount: 0,
  isLoading: false,
  error: null,

  // fetchLogs: async (params = {}) => {
  //   set({ isLoading: true, error: null });
  //   // This function is now a no-op as the backend is removed.
  //   // Logs will be managed in-memory or through a different persistence mechanism if re-implemented.
  //   console.warn("AuditLogStore: fetchLogs is a no-op as MongoDB backend has been removed.");
  //   set({ logs: [], totalLogCount: 0, isLoading: false });
  // },
  addLogEntry: (entryData) => {
    const newEntry: AuditLogEntry = {
      ...entryData,
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`, // Simple local ID
      timestamp: new Date(),
    };
    set((state) => ({
      logs: [newEntry, ...state.logs].slice(0, 500), // Keep only last 500 logs for performance
      totalLogCount: state.totalLogCount + 1,
    }));
  },
  clearLogs: () => {
    set({ logs: [], totalLogCount: 0 });
  }
}));
