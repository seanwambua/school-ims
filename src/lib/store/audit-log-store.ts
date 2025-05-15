
import { create } from 'zustand';
import type { AuditLogEntry, AuditLogActionType, AuditLogStatus } from '@/lib/types';
import { persist, createJSONStorage } from 'zustand/middleware';
import { encryptedLocalStorage } from '@/lib/encryptedStateStorage';


interface AuditLogState {
  logs: AuditLogEntry[];
  totalLogCount: number;
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date;

  addLogEntry: (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => void;
  clearLogs: () => void; 
  setLogs: (logs: AuditLogEntry[]) => void;
  fetchLogs: () => void; // Added to align with page.tsx, though it might be a no-op for local-only store
}

const auditLogDateFields = ['lastUpdated', 'timestamp'];


export const useAuditLogStore = create(
  persist<AuditLogState>(
    (set, get) => ({
      logs: [],
      totalLogCount: 0,
      isLoading: false,
      error: null,
      lastUpdated: new Date(0), 

      addLogEntry: (entryData) => {
        const newEntry: AuditLogEntry = {
          ...entryData,
          id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`, 
          timestamp: new Date(),
        };
        set((state) => ({
          logs: [newEntry, ...state.logs].slice(0, 500), 
          totalLogCount: state.totalLogCount + 1,
          lastUpdated: new Date(), 
        }));
      },
      clearLogs: () => {
        set({ logs: [], totalLogCount: 0, lastUpdated: new Date() }); 
      },
      setLogs: (logs) => set({ 
        logs: logs.map(l => ({...l, timestamp: new Date(l.timestamp)})), 
        totalLogCount: logs.length, 
        lastUpdated: new Date() 
      }),
      fetchLogs: () => { // Mock fetchLogs for local store
        set({ isLoading: true });
        // Simulate fetching if needed, or just re-set current logs
        setTimeout(() => {
            set(state => ({ logs: [...state.logs], isLoading: false, lastUpdated: new Date() }));
        }, 100); // Short delay to mimic async
      }
    }),
    {
      name: 'audit-log-storage',
      storage: createJSONStorage(() => encryptedLocalStorage, {
        replacer: (key, value) => {
          if (auditLogDateFields.includes(key) && value instanceof Date) {
            return value.toISOString();
          }
          if (key === 'logs' && Array.isArray(value)) {
            return value.map(log => ({
              ...log,
              timestamp: log.timestamp instanceof Date ? log.timestamp.toISOString() : log.timestamp,
            }));
          }
          return value;
        },
        reviver: (key, value) => {
          if (auditLogDateFields.includes(key) && typeof value === 'string') {
            const d = new Date(value);
            if (!isNaN(d.getTime())) return d;
          }
          if (key === 'logs' && Array.isArray(value)) {
            return value.map((log: any) => {
              const revivedLog = { ...log };
              if (log.timestamp && typeof log.timestamp === 'string') {
                const d = new Date(log.timestamp);
                if (!isNaN(d.getTime())) revivedLog.timestamp = d;
                else revivedLog.timestamp = new Date(0);
              } else if (!log.timestamp) {
                 revivedLog.timestamp = new Date(0);
              }
              return revivedLog;
            });
          }
          return value;
        },
      }),
      version: 1,
      migrate: (persistedState: unknown, version: number) => {
        console.log(`Migrating audit-log-storage from version ${version}`);
        return persistedState as AuditLogState;
      },
    }
  )
);

