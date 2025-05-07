
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { StaffMember, Grade } from '@/lib/types';

// Initial data from various pages
const initialCategories: string[] = []; // ["Stationery", "Cleaning Supplies", "IT Equipment", "Textbooks", "Furniture", "Sports Gear"];
const initialUnits: string[] = []; // ["pieces", "boxes", "reams", "liters", "units", "sets"];
const initialStaff: StaffMember[] = [];
// Array.from({ length: 5 }, (_, i) => ({
//   id: `staff-${i+1}`,
//   name: `Staff Member ${i + 1}`,
//   role: i % 2 === 0 ? 'Teacher' : 'Admin Staff',
// })).concat([ // From settings page
//     { id: "staff-existing-1", name: "Alice Johnson", role: "Teacher" },
//     { id: "staff-existing-2", name: "Bob Williams", role: "Admin Secretary" },
//     { id: "staff-existing-3", name: "Charlie Brown", role: "Head Teacher" },
// ]);
const initialGrades: Grade[] = [];
// Array.from({ length: 8 }, (_, i) => ({
//     id: `grade-${i+1}`,
//     name: `Grade ${i + 1}${i % 2 === 0 ? 'A' : 'B'}`,
// })).concat([ // From settings page
//     { id: "grade-existing-1", name: "Grade 1A" },
//     { id: "grade-existing-5B", name: "Grade 5B" },
//     { id: "grade-existing-7", name: "Grade 7" },
// ]);

const initialSuppliers: string[] = []; // ['Supplier A', 'Supplier B', 'Supplier C', 'Supplier D', 'New Supplier Inc.'];


interface SettingsState {
  categories: string[];
  units: string[];
  staffMembers: StaffMember[];
  grades: Grade[];
  suppliers: string[];

  addCategory: (category: string) => void;
  deleteCategory: (category: string) => void;

  addUnit: (unit: string) => void;
  deleteUnit: (unit: string) => void;

  addStaffMember: (staffData: Omit<StaffMember, 'id'>) => StaffMember;
  updateStaffMember: (updatedStaffMember: StaffMember) => void;
  deleteStaffMember: (staffId: string) => void;
  getStaffMemberById: (staffId: string) => StaffMember | undefined;


  addGrade: (gradeData: Omit<Grade, 'id'>) => Grade;
  updateGrade: (updatedGrade: Grade) => void;
  deleteGrade: (gradeId: string) => void;
  getGradeById: (gradeId: string) => Grade | undefined;

  addSupplier: (supplier: string) => void;
  deleteSupplier: (supplier: string) => void;
}

export const useSettingsStore = create(
  persist<SettingsState>(
    (set, get) => ({
      categories: [...new Set(initialCategories)].sort(),
      units: [...new Set(initialUnits)].sort(),
      staffMembers: initialStaff.filter((staff, index, self) => index === self.findIndex(s => s.id === staff.id)).sort((a,b) => a.name.localeCompare(b.name)), // Unique by ID
      grades: initialGrades.filter((grade, index, self) => index === self.findIndex(g => g.id === grade.id)).sort((a,b) => a.name.localeCompare(b.name)), // Unique by ID
      suppliers: [...new Set(initialSuppliers)].sort(),

      addCategory: (category) => {
        if (category.trim() && !get().categories.includes(category.trim())) {
          set((state) => ({ categories: [...state.categories, category.trim()].sort() }));
        }
      },
      deleteCategory: (category) => {
        set((state) => ({ categories: state.categories.filter((c) => c !== category) }));
      },

      addUnit: (unit) => {
        if (unit.trim() && !get().units.includes(unit.trim())) {
          set((state) => ({ units: [...state.units, unit.trim()].sort() }));
        }
      },
      deleteUnit: (unit) => {
        set((state) => ({ units: state.units.filter((u) => u !== unit) }));
      },

      addStaffMember: (staffData) => {
        const newStaffMember: StaffMember = {
          ...staffData,
          id: `staff-${Date.now()}`,
        };
        set((state) => ({ staffMembers: [...state.staffMembers, newStaffMember].sort((a,b) => a.name.localeCompare(b.name)) }));
        return newStaffMember;
      },
      updateStaffMember: (updatedStaffMember) => {
        set((state) => ({
          staffMembers: state.staffMembers.map((s) =>
            s.id === updatedStaffMember.id ? updatedStaffMember : s
          ).sort((a,b) => a.name.localeCompare(b.name)),
        }));
      },
      deleteStaffMember: (staffId) => {
        set((state) => ({
          staffMembers: state.staffMembers.filter((s) => s.id !== staffId),
        }));
      },
      getStaffMemberById: (staffId: string) => {
        return get().staffMembers.find(s => s.id === staffId);
      },

      addGrade: (gradeData) => {
        const newGrade: Grade = {
          ...gradeData,
          id: `grade-${Date.now()}`,
        };
        set((state) => ({ grades: [...state.grades, newGrade].sort((a,b) => a.name.localeCompare(b.name)) }));
        return newGrade;
      },
      updateGrade: (updatedGrade) => {
        set((state) => ({
          grades: state.grades.map((g) => (g.id === updatedGrade.id ? updatedGrade : g)).sort((a,b) => a.name.localeCompare(b.name)),
        }));
      },
      deleteGrade: (gradeId) => {
        set((state) => ({
          grades: state.grades.filter((g) => g.id !== gradeId),
        }));
      },
      getGradeById: (gradeId: string) => {
        return get().grades.find(g => g.id === gradeId);
      },

      addSupplier: (supplier) => {
        if (supplier.trim() && !get().suppliers.includes(supplier.trim())) {
          set((state) => ({ suppliers: [...state.suppliers, supplier.trim()].sort() }));
        }
      },
      deleteSupplier: (supplier) => {
        set((state) => ({ suppliers: state.suppliers.filter((s) => s !== supplier) }));
      },
    }),
    {
      name: 'settings-storage',
      storage: createJSONStorage(() => localStorage),
    }
  )
);
