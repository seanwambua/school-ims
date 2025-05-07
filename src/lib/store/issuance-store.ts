
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Issue, IssueType } from '@/lib/types';

// Mock data from issuance/page.tsx
const initialMockIssues: Issue[] = [];
// Array.from({ length: 45 }, (_, i) => {
//     const issueTypes: IssueType[] = ['Requisition', 'Impromptu'];
//     const issueType = issueTypes[i % issueTypes.length];
//     const requesterTypes: ('Teacher' | 'Staff' | 'Grade')[] = ['Teacher', 'Staff', 'Grade'];
//     const requesterType = requesterTypes[i % requesterTypes.length];
//     const requesterName = requesterType === 'Grade' ? `Grade ${i % 5 + 1}` : requesterType === 'Teacher' ? `Teacher ${String.fromCharCode(65 + i % 10)}` : `Staff Member ${i+1}`;

//     return {
//         id: `issue-${String(i + 1).padStart(3, '0')}`,
//         itemId: `item-${String(i % 20 + 1).padStart(3, '0')}`,
//         itemName: `Inventory Item ${i % 20 + 1}`,
//         quantityIssued: Math.floor(Math.random() * 30) + 1,
//         issuedTo: {
//             id: `${requesterType.toLowerCase()}-${i+1}`, // Ensure this ID can be resolved
//             name: requesterName,
//             type: requesterType,
//         },
//         dateIssued: new Date(Date.now() - Math.random() * 45 * 24 * 60 * 60 * 1000),
//         issuedBy: `staff-${(i % 3) + 1}`, // Mock staff issuer ID
//         type: issueType,
//         requisitionId: issueType === 'Requisition' ? `req-${String(i % 35 + 1).padStart(3, '0')}` : undefined,
//         notes: i % 5 === 0 ? 'Urgent need for class project' : undefined,
//     };
// });

interface IssuanceState {
  issues: Issue[];
  addIssue: (issueData: Omit<Issue, 'id' | 'dateIssued'>) => Issue;
  // Add other actions like getIssueById if needed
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
        // TODO: Implement logic to deduct from inventoryStore.items (already handled in NewImpromptuIssuancePage)
        return newIssue;
      },
    }),
    {
      name: 'issuance-storage',
      storage: createJSONStorage(() => localStorage),
      // Custom serialization/deserialization for Date objects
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
