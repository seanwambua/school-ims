
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { StaffMember, Grade } from '@/lib/types';
import { generateId } from '@/lib/utils';
import type { StaffFormValues, GradeFormValues } from '@/lib/schemas'; // Import Zod-defined form values

const initialCategories: string[] = [];
const initialUnits: string[] = [];
const initialStaff: StaffMember[] = [];
const initialGrades: Grade[] = [];
const initialSuppliers: string[] = [];


interface SettingsState {
  categories: string[];
  units: string[];
  staffMembers: StaffMember[];
  grades: Grade[];
  suppliers: string[];

  addCategory: (category: string) => { success: boolean, message?: string };
  updateCategory: (oldCategory: string, newCategory: string) => { success: boolean, message?: string };
  deleteCategory: (category: string) => void;

  addUnit: (unit: string) => { success: boolean, message?: string };
  updateUnit: (oldUnit: string, newUnit: string) => { success: boolean, message?: string };
  deleteUnit: (unit: string) => void;

  addStaffMember: (staffData: Omit<StaffFormValues, 'id'>) => StaffMember; // Use StaffFormValues
  updateStaffMember: (staffId: string, staffData: Omit<StaffFormValues, 'id'>) => void; // Use StaffFormValues
  deleteStaffMember: (staffId: string) => void;
  getStaffMemberById: (staffId: string) => StaffMember | undefined;


  addGrade: (gradeData: Omit<GradeFormValues, 'id'>) => Grade; // Use GradeFormValues
  updateGrade: (gradeId: string, gradeData: Omit<GradeFormValues, 'id'>) => void; // Use GradeFormValues
  deleteGrade: (gradeId: string) => void;
  getGradeById: (gradeId: string) => Grade | undefined;

  addSupplier: (supplier: string) => { success: boolean, message?: string };
  updateSupplier: (oldSupplier: string, newSupplier: string) => { success: boolean, message?: string };
  deleteSupplier: (supplier: string) => void;
}

export const useSettingsStore = create(
  persist<SettingsState>(
    (set, get) => ({
      categories: [...new Set(initialCategories)].sort(),
      units: [...new Set(initialUnits)].sort(),
      staffMembers: initialStaff.filter((staff, index, self) => index === self.findIndex(s => s.id === staff.id)).sort((a,b) => a.name.localeCompare(b.name)), 
      grades: initialGrades.filter((grade, index, self) => index === self.findIndex(g => g.id === grade.id)).sort((a,b) => a.name.localeCompare(b.name)), 
      suppliers: [...new Set(initialSuppliers)].sort(),

      addCategory: (category) => {
        const trimmedCategory = category.trim();
        if (!trimmedCategory) {
          return { success: false, message: "Category name cannot be empty." };
        }
        if (get().categories.find(c => c.toLowerCase() === trimmedCategory.toLowerCase())) {
          return { success: false, message: "This category already exists." };
        }
        set((state) => ({ categories: [...state.categories, trimmedCategory].sort() }));
        return { success: true };
      },
      updateCategory: (oldCategory, newCategory) => {
        const trimmedNewCategory = newCategory.trim();
        if (!trimmedNewCategory) {
          return { success: false, message: "Category name cannot be empty." };
        }
        if (oldCategory.toLowerCase() === trimmedNewCategory.toLowerCase() && oldCategory !== trimmedNewCategory) {
             // Allow case change
        } else if (oldCategory === trimmedNewCategory) {
            return { success: true, message: "No changes made."}; 
        }
        if (get().categories.find(c => c.toLowerCase() === trimmedNewCategory.toLowerCase() && c !== oldCategory )) {
          return { success: false, message: "This category already exists." };
        }
        set((state) => ({
          categories: [...state.categories.filter((c) => c !== oldCategory), trimmedNewCategory].sort(),
        }));
        return { success: true };
      },
      deleteCategory: (category) => {
        set((state) => ({ categories: state.categories.filter((c) => c !== category) }));
      },

      addUnit: (unit) => {
        const trimmedUnit = unit.trim();
        if (!trimmedUnit) {
          return { success: false, message: "Unit name cannot be empty." };
        }
        if (get().units.find(u => u.toLowerCase() === trimmedUnit.toLowerCase())) {
          return { success: false, message: "This unit already exists." };
        }
        set((state) => ({ units: [...state.units, trimmedUnit].sort() }));
        return { success: true };
      },
      updateUnit: (oldUnit, newUnit) => {
        const trimmedNewUnit = newUnit.trim();
        if (!trimmedNewUnit) {
          return { success: false, message: "Unit name cannot be empty." };
        }
        if (oldUnit.toLowerCase() === trimmedNewUnit.toLowerCase() && oldUnit !== newUnit) {
            // Allow case change
        } else if (oldUnit === trimmedNewUnit) {
           return { success: true, message: "No changes made."};
        }
        if (get().units.find(u => u.toLowerCase() === trimmedNewUnit.toLowerCase() && u !== oldUnit)) {
          return { success: false, message: "This unit already exists." };
        }
        set((state) => ({
          units: [...state.units.filter((u) => u !== oldUnit), trimmedNewUnit].sort(),
        }));
        return { success: true };
      },
      deleteUnit: (unit) => {
        set((state) => ({ units: state.units.filter((u) => u !== unit) }));
      },

      addStaffMember: (staffData) => {
        const newStaffMember: StaffMember = {
          ...staffData,
          id: generateId('staff'),
        };
        set((state) => ({ staffMembers: [...state.staffMembers, newStaffMember].sort((a,b) => a.name.localeCompare(b.name)) }));
        return newStaffMember;
      },
      updateStaffMember: (staffId, staffData) => {
        set((state) => ({
          staffMembers: state.staffMembers.map((s) =>
            s.id === staffId ? { ...s, ...staffData } : s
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
          id: generateId('grade'),
        };
        set((state) => ({ grades: [...state.grades, newGrade].sort((a,b) => a.name.localeCompare(b.name)) }));
        return newGrade;
      },
      updateGrade: (gradeId, gradeData) => {
        set((state) => ({
          grades: state.grades.map((g) => (g.id === gradeId ? { ...g, ...gradeData } : g)).sort((a,b) => a.name.localeCompare(b.name)),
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
        const trimmedSupplier = supplier.trim();
        if (!trimmedSupplier) {
          return { success: false, message: "Supplier name cannot be empty." };
        }
        if (get().suppliers.find(s => s.toLowerCase() === trimmedSupplier.toLowerCase())) {
          return { success: false, message: "This supplier already exists." };
        }
        set((state) => ({ suppliers: [...state.suppliers, trimmedSupplier].sort() }));
        return { success: true };
      },
      updateSupplier: (oldSupplier, newSupplier) => {
        const trimmedNewSupplier = newSupplier.trim();
        if (!trimmedNewSupplier) {
          return { success: false, message: "Supplier name cannot be empty." };
        }
        if (oldSupplier.toLowerCase() === trimmedNewSupplier.toLowerCase() && oldSupplier !== newSupplier) {
            // Allow case change
        } else if (oldSupplier === trimmedNewSupplier) {
           return { success: true, message: "No changes made."};
        }
        if (get().suppliers.find(s => s.toLowerCase() === trimmedNewSupplier.toLowerCase() && s !== oldSupplier )) {
          return { success: false, message: "This supplier already exists." };
        }
        set((state) => ({
          suppliers: [...state.suppliers.filter((s) => s !== oldSupplier), trimmedNewSupplier].sort(),
        }));
        return { success: true };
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

