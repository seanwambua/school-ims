
import { create } from 'zustand';
import type { Issue, IssueType } from '@/lib/types';

// Mock data from issuance/page.tsx
const initialMockIssues: Issue[] = Array.from({ length: 45 }, (_, i) => {
    const issueTypes: IssueType[] = ['Requisition', 'Impromptu'];
    const issueType = issueTypes[i % issueTypes.length];
    const requesterTypes: ('Teacher' | 'Staff' | 'Grade')[] = ['Teacher', 'Staff', 'Grade'];
    const requesterType = requesterTypes[i % requesterTypes.length];
    const requesterName = requesterType === 'Grade' ? `Grade ${i % 5 + 1}` : requesterType === 'Teacher' ? `Teacher ${String.fromCharCode(65 + i % 10)}` : `Staff Member ${i+1}`;

    return {
        id: `issue-${String(i + 1).padStart(3, '0')}`,
        itemId: `item-${String(i % 20 + 1).padStart(3, '0')}`,
        itemName: `Inventory Item ${i % 20 + 1}`,
        quantityIssued: Math.floor(Math.random() * 30) + 1,
        issuedTo: {
            id: `${requesterType.toLowerCase()}-${i+1}`, // Ensure this ID can be resolved
            name: requesterName,
            type: requesterType,
        },
        dateIssued: new Date(Date.now() - Math.random() * 45 * 24 * 60 * 60 * 1000),
        issuedBy: `staff-${(i % 3) + 1}`, // Mock staff issuer ID
        type: issueType,
        requisitionId: issueType === 'Requisition' ? `req-${String(i % 35 + 1).padStart(3, '0')}` : undefined,
        notes: i % 5 === 0 ? 'Urgent need for class project' : undefined,
    };
});

interface IssuanceState {
  issues: Issue[];
  addIssue: (issueData: Omit<Issue, 'id' | 'dateIssued'>) => Issue;
  // Add other actions like getIssueById if needed
}

export const useIssuanceStore = create<IssuanceState>((set) => ({
  issues: initialMockIssues,

  addIssue: (issueData) => {
    const newIssue: Issue = {
      ...issueData,
      id: `issue-${Date.now()}`,
      dateIssued: new Date(),
    };
    set((state) => ({ issues: [newIssue, ...state.issues] }));
    // TODO: Implement logic to deduct from inventoryStore.items
    return newIssue;
  },
}));
