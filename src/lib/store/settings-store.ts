
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { StaffMember, Grade } from '@/lib/types';
import { generateId } from '@/lib/utils';
import type { StaffFormValues, GradeFormValues } from '@/lib/schemas';

const initialCategories: string[] = ["Stationery", "Cleaning Supplies", "IT Equipment", "Textbooks", "Furniture", "Lab Equipment", "Sports Gear", "Art Supplies"];
const initialUnits: string[] = ["Pieces", "Boxes", "Reams", "Litres", "Packets", "Set", "Each", "Roll", "Gallon"];
const initialStaff: StaffMember[] = [];
const initialGrades: Grade[] = [];
const initialSuppliers: string[] = ["School Supplies Inc.", "Office Depot", "EduMax Solutions", "TechPro Ltd."];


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

  addStaffMember: (staffData: Omit<StaffFormValues, 'id'>) => { success: boolean, message?: string, data?: StaffMember };
  updateStaffMember: (staffId: string, staffData: Omit<StaffFormValues, 'id'>) => { success: boolean, message?: string, data?: StaffMember };
  deleteStaffMember: (staffId: string) => void;
  deleteMultipleStaffMembers: (staffIds: string[]) => void;
  getStaffMemberById: (staffId: string) => StaffMember | undefined;


  addGrade: (gradeData: Omit<GradeFormValues, 'id'>) => { success: boolean, message?: string, data?: Grade };
  updateGrade: (gradeId: string, gradeData: Omit<GradeFormValues, 'id'>) => { success: boolean, message?: string, data?: Grade };
  deleteGrade: (gradeId: string) => void;
  deleteMultipleGrades: (gradeIds: string[]) => void;
  getGradeById: (gradeId: string) => Grade | undefined;

  addSupplier: (supplier: string) => { success: boolean, message?: string };
  updateSupplier: (oldSupplier: string, newSupplier: string) => { success: boolean, message?: string };
  deleteSupplier: (supplier: string) => void;
}

const createNamedItemOperations = (
  itemName: 'categories' | 'units' | 'suppliers',
  set: (fn: (state: SettingsState) => Partial<SettingsState> | SettingsState) => void, 
  get: () => SettingsState
) => {
  const capitalizedItemName = itemName.charAt(0).toUpperCase() + itemName.slice(1, -1); // Category, Unit, Supplier
  return {
    addInternal: (name: string): { success: boolean, message?: string } => {
      const trimmedName = name.trim();
      if (!trimmedName) {
        return { success: false, message: `${capitalizedItemName} name cannot be empty.` };
      }
      const currentItems = get()[itemName] as string[];
      if (currentItems.find(item => item.toLowerCase() === trimmedName.toLowerCase())) {
        return { success: false, message: `This ${capitalizedItemName.toLowerCase()} already exists.` };
      }
      set((state) => ({ ...state, [itemName]: [...currentItems, trimmedName].sort() } as SettingsState));
      return { success: true, message: `"${trimmedName}" added successfully.` };
    },
    updateInternal: (oldName: string, newName: string): { success: boolean, message?: string } => {
      const trimmedNewName = newName.trim();
      if (!trimmedNewName) {
        return { success: false, message: `${capitalizedItemName} name cannot be empty.` };
      }
      const currentItems = get()[itemName] as string[];
      if (oldName.toLowerCase() === trimmedNewName.toLowerCase() && oldName !== trimmedNewName) {
        // Allow case change if it's the same conceptual item
         set((state) => ({
            ...state,
            [itemName]: [...currentItems.filter((item) => item.toLowerCase() !== oldName.toLowerCase()), trimmedNewName].sort(),
        } as SettingsState));
        return { success: true, message: `"${trimmedNewName}" updated successfully (case change).` };
      } else if (oldName === trimmedNewName) {
          return { success: true, message: "No changes made."};
      } else if (currentItems.find(item => item.toLowerCase() === trimmedNewName.toLowerCase() && item !== oldName)) {
        return { success: false, message: `This ${capitalizedItemName.toLowerCase()} already exists.` };
      }
      set((state) => ({
        ...state,
        [itemName]: [...currentItems.filter((item) => item !== oldName), trimmedNewName].sort(),
      } as SettingsState));
      return { success: true, message: `"${trimmedNewName}" updated successfully.` };
    },
    deleteInternal: (name: string): void => {
      set((state) => ({
        ...state,
        [itemName]: (get()[itemName] as string[]).filter((item) => item !== name),
      } as SettingsState));
    },
  };
};


export const useSettingsStore = create(
  persist<SettingsState>(
    (set, get) => {
      const categoryOps = createNamedItemOperations('categories', set, get);
      const unitOps = createNamedItemOperations('units', set, get);
      const supplierOps = createNamedItemOperations('suppliers', set, get);

      return {
        categories: [...new Set(initialCategories)].sort(),
        units: [...new Set(initialUnits)].sort(),
        staffMembers: initialStaff.filter((staff, index, self) => index === self.findIndex(s => s.id === staff.id)).sort((a,b) => a.name.localeCompare(b.name)),
        grades: initialGrades.filter((grade, index, self) => index === self.findIndex(g => g.id === grade.id)).sort((a,b) => a.name.localeCompare(b.name)),
        suppliers: [...new Set(initialSuppliers)].sort(),

        addCategory: categoryOps.addInternal,
        updateCategory: categoryOps.updateInternal,
        deleteCategory: categoryOps.deleteInternal,

        addUnit: unitOps.addInternal,
        updateUnit: unitOps.updateInternal,
        deleteUnit: unitOps.deleteInternal,

        addSupplier: supplierOps.addInternal,
        updateSupplier: supplierOps.updateInternal,
        deleteSupplier: supplierOps.deleteInternal,

        addStaffMember: (staffData) => {
          const trimmedName = staffData.name.trim();
          const trimmedRole = staffData.role.trim();
          if (!trimmedName || !trimmedRole) {
            return { success: false, message: "Staff name and role cannot be empty." };
          }
          if (get().staffMembers.find(s => s.name.toLowerCase() === trimmedName.toLowerCase())) {
            return { success: false, message: `Staff member "${trimmedName}" already exists.` };
          }
          const newStaffMember: StaffMember = {
            name: trimmedName,
            role: trimmedRole,
            id: generateId('staff'),
            // Include optional fields if they exist in staffData, otherwise they remain undefined
            ...(staffData.department && { department: staffData.department.trim() }),
            ...(staffData.email && { email: staffData.email.trim() }),
            ...(staffData.phone && { phone: staffData.phone.trim() }),
          };
          set((state) => ({ ...state, staffMembers: [...state.staffMembers, newStaffMember].sort((a,b) => a.name.localeCompare(b.name)) }));
          return { success: true, message: `"${trimmedName}" added successfully.`, data: newStaffMember };
        },
        updateStaffMember: (staffId, staffData) => {
          const trimmedName = staffData.name.trim();
          const trimmedRole = staffData.role.trim();
          if (!trimmedName || !trimmedRole) {
            return { success: false, message: "Staff name and role cannot be empty." };
          }
          const existingStaffByName = get().staffMembers.find(s => s.name.toLowerCase() === trimmedName.toLowerCase() && s.id !== staffId);
          if (existingStaffByName) {
            return { success: false, message: `Another staff member with the name "${trimmedName}" already exists.` };
          }
          let updatedStaffMember: StaffMember | undefined;
          set((state) => {
            const newStaffMembers = state.staffMembers.map((s) => {
              if (s.id === staffId) {
                updatedStaffMember = { 
                    ...s, 
                    name: trimmedName, 
                    role: trimmedRole,
                    department: staffData.department ? staffData.department.trim() : undefined,
                    email: staffData.email ? staffData.email.trim() : undefined,
                    phone: staffData.phone ? staffData.phone.trim() : undefined,
                 };
                return updatedStaffMember;
              }
              return s;
            }).sort((a,b) => a.name.localeCompare(b.name));
            return { ...state, staffMembers: newStaffMembers };
          });
           return { success: true, message: `"${trimmedName}" updated successfully.`, data: updatedStaffMember };
        },
        deleteStaffMember: (staffId) => {
          set((state) => ({
            ...state,
            staffMembers: state.staffMembers.filter((s) => s.id !== staffId),
          }));
        },
        deleteMultipleStaffMembers: (staffIds) => {
          set((state) => ({
            ...state,
            staffMembers: state.staffMembers.filter((s) => !staffIds.includes(s.id)),
          }));
        },
        getStaffMemberById: (staffId: string) => {
          return get().staffMembers.find(s => s.id === staffId);
        },

        addGrade: (gradeData) => {
          const trimmedName = gradeData.name.trim();
          if (!trimmedName) {
            return { success: false, message: "Grade/Class name cannot be empty." };
          }
           if (get().grades.find(g => g.name.toLowerCase() === trimmedName.toLowerCase())) {
            return { success: false, message: `Grade/Class "${trimmedName}" already exists.` };
          }
          const newGrade: Grade = {
            name: trimmedName,
            id: generateId('grade'),
            ...(gradeData.teacherInCharge && { teacherInCharge: gradeData.teacherInCharge.trim() }),
          };
          set((state) => ({ ...state, grades: [...state.grades, newGrade].sort((a,b) => a.name.localeCompare(b.name)) }));
          return { success: true, message: `"${trimmedName}" added successfully.`, data: newGrade };
        },
        updateGrade: (gradeId, gradeData) => {
          const trimmedName = gradeData.name.trim();
           if (!trimmedName) {
            return { success: false, message: "Grade/Class name cannot be empty." };
          }
          const existingGradeByName = get().grades.find(g => g.name.toLowerCase() === trimmedName.toLowerCase() && g.id !== gradeId);
          if (existingGradeByName) {
            return { success: false, message: `Another grade/class with the name "${trimmedName}" already exists.` };
          }
          let updatedGrade: Grade | undefined;
          set((state) => {
            const newGrades = state.grades.map((g) => {
                if (g.id === gradeId) {
                    updatedGrade = { 
                        ...g, 
                        name: trimmedName,
                        teacherInCharge: gradeData.teacherInCharge ? gradeData.teacherInCharge.trim() : undefined,
                    };
                    return updatedGrade;
                }
                return g;
            }).sort((a,b) => a.name.localeCompare(b.name));
            return { ...state, grades: newGrades };
        });
          return { success: true, message: `"${trimmedName}" updated successfully.`, data: updatedGrade };
        },
        deleteGrade: (gradeId) => {
          set((state) => ({
            ...state,
            grades: state.grades.filter((g) => g.id !== gradeId),
          }));
        },
        deleteMultipleGrades: (gradeIds) => {
          set((state) => ({
            ...state,
            grades: state.grades.filter((g) => !gradeIds.includes(g.id)),
          }));
        },
        getGradeById: (gradeId: string) => {
          return get().grades.find(g => g.id === gradeId);
        },
      };
    },
    {
      name: 'settings-storage',
      storage: createJSONStorage(() => localStorage),
      // Custom serialize/deserialize to handle Date objects if any were added later
      serialize: (data) => JSON.stringify(data),
      deserialize: (str) => {
        const data = JSON.parse(str);
        const state = data.state || {}; 
        return {
          ...data,
          state: {
            ...state,
            categories: Array.isArray(state.categories) ? state.categories.filter((c: unknown): c is string => typeof c === 'string' && c.trim() !== "").sort() : initialCategories,
            units: Array.isArray(state.units) ? state.units.filter((u: unknown): u is string => typeof u === 'string' && u.trim() !== "").sort() : initialUnits,
            suppliers: Array.isArray(state.suppliers) ? state.suppliers.filter((s: unknown): s is string => typeof s === 'string' && s.trim() !== "").sort() : initialSuppliers,
            staffMembers: Array.isArray(state.staffMembers) ? state.staffMembers.filter((s: StaffMember) => s && typeof s.id === 'string' && s.id.trim() !== "" && typeof s.name === 'string' && s.name.trim() !== "").sort((a: StaffMember, b: StaffMember) => a.name.localeCompare(b.name)) : initialStaff,
            grades: Array.isArray(state.grades) ? state.grades.filter((g: Grade) => g && typeof g.id === 'string' && g.id.trim() !== "" && typeof g.name === 'string' && g.name.trim() !== "").sort((a: Grade, b: Grade) => a.name.localeCompare(b.name)) : initialGrades,
          },
        };
      },
    }
  )
);
