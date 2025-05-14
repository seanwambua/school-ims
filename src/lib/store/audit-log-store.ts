
import { create } from 'zustand';
import type { AuditLogEntry, AuditLogActionType, AuditLogStatus } from '@/lib/types';

interface AuditLogState {
  logs: AuditLogEntry[];
  totalLogCount: number;
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date; // Add lastUpdated for consistency if persisting

  addLogEntry: (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => void;
  clearLogs: () => void; 
}

export const useAuditLogStore = create<AuditLogState>((set, get) => ({
  logs: [],
  totalLogCount: 0,
  isLoading: false,
  error: null,
  lastUpdated: new Date(0), // Initialize lastUpdated

  addLogEntry: (entryData) => {
    const newEntry: AuditLogEntry = {
      ...entryData,
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`, 
      timestamp: new Date(),
    };
    set((state) => ({
      logs: [newEntry, ...state.logs].slice(0, 500), 
      totalLogCount: state.totalLogCount + 1,
      lastUpdated: new Date(), // Update lastUpdated
    }));
  },
  clearLogs: () => {
    set({ logs: [], totalLogCount: 0, lastUpdated: new Date() }); // Update lastUpdated
  }
}));

// If you decide to persist this store later, you'd add the persist middleware here
// similar to other stores, including serialize/deserialize for the 'lastUpdated' Date.
// Example (if persisting):
/*
import { persist, createJSONStorage } from 'zustand/middleware';

export const useAuditLogStore = create(
  persist<AuditLogState>(
    (set, get) => ({
      // ... (store implementation as above) ...
    }),
    {
      name: 'audit-log-storage',
      storage: createJSONStorage(() => localStorage),
      serialize: (data) => {
        const { logs, lastUpdated, ...restOfState } = data.state;
        const serializedState = {
          ...restOfState,
          logs: logs.map(log => ({
            ...log,
            timestamp: log.timestamp instanceof Date ? log.timestamp.toISOString() : String(log.timestamp),
          })),
          lastUpdated: lastUpdated instanceof Date ? lastUpdated.toISOString() : String(lastUpdated),
        };
        return JSON.stringify({ ...data, state: serializedState });
      },
      deserialize: (str) => {
        const data = JSON.parse(str);
        const state = data.state || {};
        return {
          ...data,
          state: {
            ...state,
            logs: Array.isArray(state.logs) ? state.logs.map((log: any) => ({
              ...log,
              timestamp: new Date(log.timestamp),
            })) : [],
            lastUpdated: state.lastUpdated ? new Date(state.lastUpdated) : new Date(0),
          },
        };
      },
    }
  )
);
*/
