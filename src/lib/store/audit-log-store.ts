
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { AuditLogEntry as PrismaAuditLogEntry } from '@prisma/client';
import type { AuditLogEntry, AuditLogActionType, AuditLogStatus } from '@/lib/types';
import { generateId } from '@/lib/utils';
// Removed encryptedLocalStorage
// import { encryptedLocalStorage } from '@/lib/encryptedStateStorage';

interface AuditLogFilters {
  userId?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}

const auditLogDateFields = ['timestamp', 'createdAt', 'updatedAt'];

interface AuditLogState {
  logs: AuditLogEntry[];
  totalLogCount: number;
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;

  fetchLogs: (filters?: AuditLogFilters) => Promise<void>;
  addLogEntry: (entryData: Omit<AuditLogEntry, 'id' | 'timestamp' | 'createdAt' | 'updatedAt' | 'userIdClerk'> & { userIdClerk?: string | null }) => AuditLogEntry | null;
  clearLogs: () => boolean;
  setLogs: (logs: AuditLogEntry[]) => void;
}

export const useAuditLogStore = create(
  persist<AuditLogState>(
    (set, get) => ({
      logs: [],
      totalLogCount: 0,
      isLoading: false,
      error: null,
      lastUpdated: null,

      fetchLogs: async (filters = {}) => {
        set({ isLoading: false, lastUpdated: new Date() });
      },

      addLogEntry: (entryData) => {
        try {
          const now = new Date();
          const newEntry: AuditLogEntry = {
            id: generateId('log'),
            timestamp: now,
            action: entryData.action,
            user: entryData.user,
            details: entryData.details,
            status: entryData.status,
            targetId: entryData.targetId || null,
            previousState: entryData.previousState || null,
            newState: entryData.newState || null,
            userIdClerk: entryData.userIdClerk || null,
            createdAt: now,
            updatedAt: now,
          };
          
          set((state) => ({
            logs: [newEntry, ...state.logs].slice(0, 500),
            totalLogCount: (state.totalLogCount || 0) + 1,
            lastUpdated: new Date(),
            error: null,
          }));
          return newEntry;
        } catch (e) {
            console.error("Error adding audit log locally:", e);
            set({ error: "Failed to add audit log locally" });
            return null;
        }
      },

      clearLogs: () => {
        try {
            set({ logs: [], totalLogCount: 0, lastUpdated: new Date(), error: null });
            return true;
        } catch (e) {
            console.error("Error clearing logs locally:", e);
            set({ error: "Failed to clear logs locally" });
            return false;
        }
      },

      setLogs: (logs) => set({
        logs: logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
        totalLogCount: logs.length,
        isLoading: false,
        error: null,
        lastUpdated: new Date()
      }),
    }),
    {
      name: 'audit-log-storage',
      storage: createJSONStorage(() => localStorage, { // Changed to localStorage
         replacer: (key, value) => {
          if (auditLogDateFields.includes(key) && value instanceof Date) {
            return value.toISOString();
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
              auditLogDateFields.forEach(dateKey => {
                if (log[dateKey] && typeof log[dateKey] === 'string') {
                  const d = new Date(log[dateKey]);
                  if (!isNaN(d.getTime())) revivedLog[dateKey] = d;
                  else revivedLog[dateKey] = new Date(0);
                } else {
                  revivedLog[dateKey] = new Date(0);
                }
              });
              return revivedLog;
            });
          }
          return value;
        },
      }),
      version: 3, // Incremented version
      migrate: (persistedState: unknown, version: number) => {
        console.log(`Migrating audit-log-storage from version ${version} to 3 (encryption removed).`);
        return persistedState as AuditLogState;
      },
    }
  )
);

if (typeof window !== 'undefined') {
  useAuditLogStore.getState().fetchLogs();
}
