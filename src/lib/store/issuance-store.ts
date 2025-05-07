
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Issue, IssueType } from '@/lib/types';
import { generateId } from '@/lib/utils';

const initialMockIssues: Issue[] = [];

interface IssuanceState {
  issues: Issue[];
  addIssue: (issueData: Omit<Issue, 'id' | 'dateIssued'>) => Issue;
  deleteIssue: (issueId: string) => void; 
  deleteMultipleIssues: (issueIds: string[]) => void; 
  getIssuesByPeriod: (startDate: Date, endDate: Date, type?: IssueType) => Issue[];
  countIssuesToday: (type?: IssueType) => number;
}

export const useIssuanceStore = create(
  persist<IssuanceState>(
    (set, get) => ({
      issues: initialMockIssues,

      addIssue: (issueData) => {
        const newIssue: Issue = {
          ...issueData,
          id: generateId('issue'),
          dateIssued: new Date(),
        };
        set((state) => ({ issues: [newIssue, ...state.issues].sort((a,b) => new Date(b.dateIssued).getTime() - new Date(a.dateIssued).getTime()) }));
        return newIssue;
      },

      deleteIssue: (issueId) => {
        set((state) => ({
          issues: state.issues.filter((issue) => issue.id !== issueId),
        }));
      },

      deleteMultipleIssues: (issueIds) => {
        set((state) => ({
          issues: state.issues.filter((issue) => !issueIds.includes(issue.id)),
        }));
      },
      getIssuesByPeriod: (startDate, endDate, type) => {
        return get().issues.filter(issue => {
          const issueDate = new Date(issue.dateIssued);
          const typeMatch = type ? issue.type === type : true;
          return issueDate >= startDate && issueDate <= endDate && typeMatch;
        });
      },
      countIssuesToday: (type) => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);
        return get().getIssuesByPeriod(today, tomorrow, type).length;
      }
    }),
    {
      name: 'issuance-storage',
      storage: createJSONStorage(() => localStorage),
      serialize: (data) => {
        return JSON.stringify({
          ...data,
          state: {
            ...data.state,
            issues: data.state.issues.map(issue => ({
              ...issue,
              dateIssued: issue.dateIssued instanceof Date ? issue.dateIssued.toISOString() : issue.dateIssued,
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
            issues: data.state.issues.map((issue: Issue & { dateIssued: string }) => ({
              ...issue,
              dateIssued: new Date(issue.dateIssued),
            })),
          },
        };
      },
    }
  )
);

