
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { StaffMember, Grade } from '@/lib/types';
import { generateId } from '@/lib/utils';
import type { StaffFormValues, GradeFormValues } from '@/lib/schemas';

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
  settingsLastUpdated: Date; // For the whole settings object, primarily for simple arrays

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

  // For sync
  setSettings: (settings: {categories: string[], units: string[], suppliers: string[], staffMembers: StaffMember[], grades: Grade[], settingsLastUpdated: Date }) => void;
}

const createNamedItemOperations = (
  itemName: 'categories' | 'units' | 'suppliers',
  set: (fn: (state: SettingsState) => Partial<SettingsState> | SettingsState) => void, 
  get: () => SettingsState
) => {
  const capitalizedItemName = itemName.charAt(0).toUpperCase() + itemName.slice(1, -1); 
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
      set((state) => ({ ...state, [itemName]: [...currentItems, trimmedName].sort(), settingsLastUpdated: new Date() } as SettingsState));
      return { success: true, message: `"${trimmedName}" added successfully.` };
    },
    updateInternal: (oldName: string, newName: string): { success: boolean, message?: string } => {
      const trimmedNewName = newName.trim();
      if (!trimmedNewName) {
        return { success: false, message: `${capitalizedItemName} name cannot be empty.` };
      }
      const currentItems = get()[itemName] as string[];
      if (oldName.toLowerCase() === trimmedNewName.toLowerCase() && oldName !== trimmedNewName) {
         set((state) => ({
            ...state,
            [itemName]: [...currentItems.filter((item) => item.toLowerCase() !== oldName.toLowerCase()), trimmedNewName].sort(),
            settingsLastUpdated: new Date() 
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
        settingsLastUpdated: new Date()
      } as SettingsState));
      return { success: true, message: `"${trimmedNewName}" updated successfully.` };
    },
    deleteInternal: (name: string): void => {
      set((state) => ({
        ...state,
        [itemName]: (get()[itemName] as string[]).filter((item) => item !== name),
        settingsLastUpdated: new Date()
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
        categories: initialCategories,
        units: initialUnits,
        staffMembers: initialStaff,
        grades: initialGrades,
        suppliers: initialSuppliers,
        settingsLastUpdated: new Date(0), // Initialize to epoch or a very old date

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
            lastUpdated: new Date(), // Set lastUpdated
            ...(staffData.department && { department: staffData.department.trim() }),
            ...(staffData.email && { email: staffData.email.trim() }),
            ...(staffData.phone && { phone: staffData.phone.trim() }),
          };
          set((state) => ({ ...state, staffMembers: [...state.staffMembers, newStaffMember].sort((a,b) => a.name.localeCompare(b.name)), settingsLastUpdated: new Date() }));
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
                    lastUpdated: new Date(), // Update lastUpdated
                 };
                return updatedStaffMember;
              }
              return s;
            }).sort((a,b) => a.name.localeCompare(b.name));
            return { ...state, staffMembers: newStaffMembers, settingsLastUpdated: new Date() };
          });
           return { success: true, message: `"${trimmedName}" updated successfully.`, data: updatedStaffMember };
        },
        deleteStaffMember: (staffId) => {
          set((state) => ({
            ...state,
            staffMembers: state.staffMembers.filter((s) => s.id !== staffId),
            settingsLastUpdated: new Date()
          }));
        },
        deleteMultipleStaffMembers: (staffIds) => {
          set((state) => ({
            ...state,
            staffMembers: state.staffMembers.filter((s) => !staffIds.includes(s.id)),
            settingsLastUpdated: new Date()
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
            lastUpdated: new Date(), // Set lastUpdated
            ...(gradeData.teacherInCharge && { teacherInCharge: gradeData.teacherInCharge.trim() }),
          };
          set((state) => ({ ...state, grades: [...state.grades, newGrade].sort((a,b) => a.name.localeCompare(b.name)), settingsLastUpdated: new Date() }));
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
                        lastUpdated: new Date(), // Update lastUpdated
                    };
                    return updatedGrade;
                }
                return g;
            }).sort((a,b) => a.name.localeCompare(b.name));
            return { ...state, grades: newGrades, settingsLastUpdated: new Date() };
        });
          return { success: true, message: `"${trimmedName}" updated successfully.`, data: updatedGrade };
        },
        deleteGrade: (gradeId) => {
          set((state) => ({
            ...state,
            grades: state.grades.filter((g) => g.id !== gradeId),
            settingsLastUpdated: new Date()
          }));
        },
        deleteMultipleGrades: (gradeIds) => {
          set((state) => ({
            ...state,
            grades: state.grades.filter((g) => !gradeIds.includes(g.id)),
            settingsLastUpdated: new Date()
          }));
        },
        getGradeById: (gradeId: string) => {
          return get().grades.find(g => g.id === gradeId);
        },
        // For sync
        setSettings: (settings) => set({
          categories: settings.categories.sort(),
          units: settings.units.sort(),
          suppliers: settings.suppliers.sort(),
          staffMembers: settings.staffMembers.sort((a,b) => a.name.localeCompare(b.name)),
          grades: settings.grades.sort((a,b) => a.name.localeCompare(b.name)),
          settingsLastUpdated: settings.settingsLastUpdated
        }),
      };
    },
    {
      name: 'settings-storage',
      storage: createJSONStorage(() => localStorage),
      serialize: (data) => {
        return JSON.stringify({
          ...data,
          state: {
            ...data.state,
            staffMembers: data.state.staffMembers.map(staff => ({
              ...staff,
              lastUpdated: staff.lastUpdated instanceof Date ? staff.lastUpdated.toISOString() : staff.lastUpdated,
            })),
            grades: data.state.grades.map(grade => ({
              ...grade,
              lastUpdated: grade.lastUpdated instanceof Date ? grade.lastUpdated.toISOString() : grade.lastUpdated,
            })),
            settingsLastUpdated: data.state.settingsLastUpdated instanceof Date ? data.state.settingsLastUpdated.toISOString() : data.state.settingsLastUpdated,
          },
        });
      },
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
            staffMembers: Array.isArray(state.staffMembers) ? state.staffMembers.filter((s: StaffMember) => s && typeof s.id === 'string' && s.id.trim() !== "" && typeof s.name === 'string' && s.name.trim() !== "").map((s: StaffMember & {lastUpdated: string | Date}) => ({...s, lastUpdated: new Date(s.lastUpdated) })).sort((a: StaffMember, b: StaffMember) => a.name.localeCompare(b.name)) : initialStaff,
            grades: Array.isArray(state.grades) ? state.grades.filter((g: Grade) => g && typeof g.id === 'string' && g.id.trim() !== "" && typeof g.name === 'string' && g.name.trim() !== "").map((g: Grade & {lastUpdated: string | Date}) => ({...g, lastUpdated: new Date(g.lastUpdated)})).sort((a: Grade, b: Grade) => a.name.localeCompare(b.name)) : initialGrades,
            settingsLastUpdated: state.settingsLastUpdated ? new Date(state.settingsLastUpdated) : new Date(0),
          },
        };
      },
    }
  )
);

