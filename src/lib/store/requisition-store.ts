
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Requisition, RequisitionItem, RequisitionStatus } from '@/lib/types';
import { getDisplayValue, prepareOptionalValueForStorage, prepareValueForStorage } from '@/lib/utils';
import type { RequisitionFormValues } from '@/lib/schemas'; // Import form values
import { encryptedLocalStorage } from '@/lib/encryptedStateStorage';
import { processApiRequisition } from '../api/apiUtils'; // Assuming you'll create this

interface RequisitionState {
  requisitions: Requisition[];
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;

  fetchRequisitions: () => Promise<void>;
  addRequisition: (requisitionData: RequisitionFormValues) => Promise<Requisition | null>;
  updateRequisitionStatus: (requisitionId: string, status: RequisitionStatus, adminUserId?: string) => Promise<boolean>;
  batchUpdateRequisitionStatus: (requisitionIds: string[], status: RequisitionStatus, adminUserId?: string) => Promise<number>;
  updateRequisition: (requisitionId: string, updatedData: RequisitionFormValues) => Promise<boolean>;
  deleteRequisition: (requisitionId: string) => Promise<boolean>;
  deleteMultipleRequisitions: (requisitionIds: string[]) => Promise<boolean>;
  getRequisitionById: (requisitionId: string) => Requisition | undefined;
  getPendingRequisitionsCount: () => number;
  setRequisitions: (requisitions: Requisition[]) => void;
}

const requisitionDateFields = ['lastUpdated', 'dateRequested', 'dateApproved', 'dateIssued'];

export const useRequisitionStore = create(
  persist<RequisitionState>(
    (set, get) => ({
      requisitions: [],
      isLoading: false,
      error: null,
      lastUpdated: null,

      fetchRequisitions: async () => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch('/api/requisitions');
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Failed to fetch requisitions' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
          }
          const data = await response.json();
          set({
            requisitions: data.map(processApiRequisition).sort((a: Requisition, b: Requisition) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime()),
            isLoading: false,
            lastUpdated: new Date()
          });
        } catch (error: any) {
          console.error("Failed to fetch requisitions:", error);
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
        }
      },

      addRequisition: async (requisitionData) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch('/api/requisitions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requisitionData),
          });
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Failed to add requisition' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
          }
          const newRequisition = await response.json();
          const processedNewRequisition = processApiRequisition(newRequisition);
          set((state) => ({
            requisitions: [...state.requisitions, processedNewRequisition].sort((a, b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime()),
            isLoading: false,
            lastUpdated: new Date()
          }));
          return processedNewRequisition;
        } catch (error: any) {
          console.error("Failed to add requisition:", error);
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
          return null;
        }
      },

      updateRequisition: async (requisitionId, updatedData) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch(`/api/requisitions/${requisitionId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...updatedData, operation: 'amend' }), // Indicate amendment
          });
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Failed to update requisition' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
          }
          const updatedRequisition = await response.json();
          const processedUpdatedRequisition = processApiRequisition(updatedRequisition);
          set(state => ({
            requisitions: state.requisitions.map(req =>
              req.id === requisitionId ? processedUpdatedRequisition : req
            ).sort((a, b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime()),
            isLoading: false,
            lastUpdated: new Date()
          }));
          return true;
        } catch (error: any) {
          console.error("Failed to update requisition:", error);
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
          return false;
        }
      },

      updateRequisitionStatus: async (requisitionId, status, adminUserId) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch(`/api/requisitions/${requisitionId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status, adminUserId, operation: 'status_update' }),
          });
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Failed to update requisition status' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
          }
          const updatedRequisition = await response.json();
          const processed = processApiRequisition(updatedRequisition);
          set(state => ({
            requisitions: state.requisitions.map(req => (req.id === requisitionId ? processed : req)).sort((a,b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime()),
            isLoading: false,
            lastUpdated: new Date(),
          }));
          return true;
        } catch (error: any) {
          console.error(`Failed to update status for requisition ${requisitionId}:`, error);
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
          return false;
        }
      },

      batchUpdateRequisitionStatus: async (requisitionIds, status, adminUserId) => {
        set({ isLoading: true, error: null });
        let successCount = 0;
        const currentRequisitions = get().requisitions;
        const updatedRequisitionsState = [...currentRequisitions];
        let cumulativeError = "";

        for (const reqId of requisitionIds) {
          try {
            const response = await fetch(`/api/requisitions/${reqId}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ status, adminUserId, operation: 'status_update' }),
            });
            if (!response.ok) {
              const errorData = await response.json().catch(() => ({ message: `Failed to update status for req ${reqId}`}));
              const reqNumber = currentRequisitions.find(r => r.id === reqId)?.requisitionNumber || reqId;
              const errorMessage = `Req ${reqNumber}: ${errorData.message || response.statusText}`;
              console.error(errorMessage);
              cumulativeError = cumulativeError ? `${cumulativeError}; ${errorMessage}` : errorMessage;
              continue;
            }
            const updatedReqFromServer = await response.json();
            const processed = processApiRequisition(updatedReqFromServer);
            const index = updatedRequisitionsState.findIndex(r => r.id === reqId);
            if (index !== -1) {
              updatedRequisitionsState[index] = processed;
              successCount++;
            }
          } catch (error: any) {
            const reqNumber = currentRequisitions.find(r => r.id === reqId)?.requisitionNumber || reqId;
            const errorMessage = `Req ${reqNumber} (local error): ${error.message}`;
            console.error(errorMessage, error);
            cumulativeError = cumulativeError ? `${cumulativeError}; ${errorMessage}` : errorMessage;
          }
        }
        set({
          requisitions: updatedRequisitionsState.sort((a,b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime()),
          isLoading: false,
          error: cumulativeError || null,
          lastUpdated: new Date()
        });
        return successCount;
      },

      deleteRequisition: async (requisitionId) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch(`/api/requisitions/${requisitionId}`, { method: 'DELETE' });
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Failed to delete requisition' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
          }
          set(state => ({
            requisitions: state.requisitions.filter(req => req.id !== requisitionId),
            isLoading: false,
            lastUpdated: new Date()
          }));
          return true;
        } catch (error: any) {
          console.error("Failed to delete requisition:", error);
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
          return false;
        }
      },

      deleteMultipleRequisitions: async (requisitionIds) => {
         set({ isLoading: true, error: null });
        let allSuccessful = true;
        let successfullyDeletedIds: string[] = [];
        let cumulativeError = "";
        const currentRequisitions = get().requisitions;

        for (const reqId of requisitionIds) {
            try {
                const response = await fetch(`/api/requisitions/${reqId}`, { method: 'DELETE' });
                if (!response.ok) {
                    allSuccessful = false;
                    const errorData = await response.json().catch(() => ({ message: `Failed to delete req ${reqId}`}));
                    const reqNumber = currentRequisitions.find(r => r.id === reqId)?.requisitionNumber || reqId;
                    const errorMessage = `Req ${reqNumber}: ${errorData.message || response.statusText}`;
                    console.error(errorMessage);
                    cumulativeError = cumulativeError ? `${cumulativeError}; ${errorMessage}` : errorMessage;
                } else {
                     successfullyDeletedIds.push(reqId);
                }
            } catch (error: any) {
                allSuccessful = false;
                const reqNumber = currentRequisitions.find(r => r.id === reqId)?.requisitionNumber || reqId;
                const errorMessage = `Req ${reqNumber} (local error): ${error.message}`;
                console.error(errorMessage, error);
                cumulativeError = cumulativeError ? `${cumulativeError}; ${errorMessage}` : errorMessage;
            }
        }
         if(successfullyDeletedIds.length > 0){
            set(state => ({
                requisitions: state.requisitions.filter(req => !successfullyDeletedIds.includes(req.id)),
            }));
        }
        set({ isLoading: false, error: cumulativeError || null, lastUpdated: new Date() });
        return allSuccessful;
      },

      getRequisitionById: (requisitionId: string): Requisition | undefined => {
        return get().requisitions.find(req => req.id === requisitionId);
      },
      getPendingRequisitionsCount: () => {
        return get().requisitions.filter(req => {
            const status = getDisplayValue(req.status) as RequisitionStatus; // Assuming getDisplayValue handles decryption
            return status === 'Pending' || status === 'Approved';
        }).length;
      },
      setRequisitions: (requisitions) => set({
          requisitions: requisitions.map(processApiRequisition).sort((a,b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime()),
          isLoading: false,
          error: null,
          lastUpdated: new Date()
      }),
    }),
    {
      name: 'requisition-storage',
      storage: createJSONStorage(() => encryptedLocalStorage, {
        replacer: (key, value) => {
          if (requisitionDateFields.includes(key) && value instanceof Date) {
            return value.toISOString();
          }
          if (key === 'requisitions' && Array.isArray(value)) {
            return value.map(req => {
              const serializedReq = { ...req };
              requisitionDateFields.forEach(dateKey => {
                if (req[dateKey] instanceof Date) {
                  serializedReq[dateKey] = req[dateKey].toISOString();
                }
              });
              return serializedReq;
            });
          }
          return value;
        },
        reviver: (key, value) => {
          if (requisitionDateFields.includes(key) && typeof value === 'string') {
            const d = new Date(value);
            if (!isNaN(d.getTime())) return d;
             // Handle null/undefined dates for optional fields
            if (value === null || value === undefined) return undefined;
          }
          if (key === 'requisitions' && Array.isArray(value)) {
            return value.map((req: any) => {
              const revivedReq = { ...req };
              requisitionDateFields.forEach(dateKey => {
                 if (req[dateKey] && typeof req[dateKey] === 'string') {
                    const d = new Date(req[dateKey]);
                    if (!isNaN(d.getTime())) revivedReq[dateKey] = d;
                    // Keep null/undefined if original was such
                    else if (req[dateKey] === null || req[dateKey] === undefined) revivedReq[dateKey] = undefined;
                    else revivedReq[dateKey] = new Date(0);
                } else if (!req[dateKey] && (dateKey === 'dateApproved' || dateKey === 'dateIssued')) {
                     revivedReq[dateKey] = undefined;
                } else if (!req[dateKey]) { // For required dates like dateRequested, lastUpdated
                    revivedReq[dateKey] = new Date(0);
                }
              });
              return revivedReq;
            });
          }
          return value;
        },
      }),
      version: 2, // Incremented version
      migrate: (persistedState: unknown, version: number) => {
        console.log(`Migrating requisition-storage from version ${version}`);
        // Add any specific migration logic here if needed between versions
        return persistedState as RequisitionState;
      },
    }
  )
);

if (typeof window !== 'undefined') {
  useRe