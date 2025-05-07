
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Issue, IssueType } from '@/lib/types';

const initialMockIssues: Issue[] = [];

interface IssuanceState {
  issues: Issue[];
  addIssue: (issueData: Omit<Issue, 'id' | 'dateIssued'>) => Issue;
  deleteIssue: (issueId: string) => void; // New
  deleteMultipleIssues: (issueIds: string[]) => void; // New
}

export const useIssuanceStore = create(
  persist<IssuanceState>(
    (set) => ({
      issues: initialMockIssues,

      addIssue: (issueData) => {
        const newIssue: Issue = {
          ...issueData,
          id: `issue-${Date.now()}`,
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
