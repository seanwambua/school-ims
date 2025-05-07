
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { AuditLogEntry, AuditLogActionType, AuditLogStatus } from '@/lib/types';
import { generateId } from '@/lib/utils';

const MAX_LOGS = 500; // Limit the number of logs stored to prevent excessive local storage usage

interface AuditLogState {
  logs: AuditLogEntry[];
  addLogEntry: (logData: Omit<AuditLogEntry, 'id' | 'timestamp'>) => void;
  clearLogs: () => void;
}

export const useAuditLogStore = create(
  persist<AuditLogState>(
    (set, get) => ({
      logs: [],
      addLogEntry: (logData) => {
        const newLog: AuditLogEntry = {
          ...logData,
          id: generateId('log'),
          timestamp: new Date(),
        };
        set((state) => ({
          // Add new log and keep existing logs, then sort and slice
          logs: [newLog, ...state.logs]
            .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
            .slice(0, MAX_LOGS), 
        }));
      },
      clearLogs: () => {
        set({ logs: [] });
      },
    }),
    {
      name: 'audit-log-storage',
      storage: createJSONStorage(() => localStorage),
      serialize: (data) => {
        return JSON.stringify({
          ...data,
          state: {
            ...data.state,
            logs: data.state.logs.map(log => ({
              ...log,
              timestamp: log.timestamp instanceof Date ? log.timestamp.toISOString() : log.timestamp,
            })),
          },
        });
      },
      deserialize: (str) => {
        const data = JSON.parse(str);
        return {
          ...data,
          state: {
            ...data.state,
            logs: data.state.logs.map((log: AuditLogEntry & { timestamp: string }) => ({
              ...log,
              timestamp: new Date(log.timestamp),
            })),
          },
        };
      },
    }
  )
);
