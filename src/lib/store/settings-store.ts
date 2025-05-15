
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { StaffMember, Grade } from '@/lib/types';
import { generateId } from '@/lib/utils';
import type { StaffFormValues, GradeFormValues } from '@/lib/schemas';
import { encryptedLocalStorage } from '@/lib/encryptedStateStorage';
import { getDisplayValue, prepareOptionalValueForStorage, prepareValueForStorage } from '@/lib/utils';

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
  lastUpdated: Date; 

  addCategory: (category: string) => { success: boolean, message?: string };
  updateCategory: (oldCategory: string, newCategory: string) => { success: boolean, message?: string };
  deleteCategory: (category: string) => void;

  addUnit: (unit: string) => { success: boolean, message?: string };
  updateUnit: (oldUnit: string, newUnit: string) => { success: boolean, message?: string };
  deleteUnit: (unit: string) => void;

  addStaffMember: (staffData: Partial<Omit<StaffFormValues, 'id'>> & Pick<StaffFormValues, 'name'>) => { success: boolean, message?: string, data?: StaffMember };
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

  setSettings: (settings: {categories: string[], units: string[], suppliers: string[], staffMembers: StaffMember[], grades: Grade[], lastUpdated: Date | string }) => void;
}

const createNamedItemOperations = (
  itemName: 'categories' | 'units' | 'suppliers',
  set: (fn: (state: SettingsState) => Partial<SettingsState> | SettingsState) => void, 
  get: () => SettingsState
) => {
  const capitalizedItemName = itemName.charAt(0).toUpperCase() + itemName.slice(1, -1); 
  return {
    addInternal: (name: string): { success: boolean, message?: string } => {
      const trimmedName = prepareValueForStorage(name)!; // Encrypt if needed
      if (!trimmedName) {
        return { success: false, message: `${capitalizedItemName} name cannot be empty.` };
      }
      const currentItems = get()[itemName] as string[];
      // Compare with decrypted values from store if checking for existence
      if (currentItems.find(item => getDisplayValue(item).toLowerCase() === getDisplayValue(trimmedName).toLowerCase())) {
        return { success: false, message: `This ${capitalizedItemName.toLowerCase()} already exists.` };
      }
      set((state) => ({ ...state, [itemName]: [...currentItems, trimmedName].sort((a,b) => getDisplayValue(a).localeCompare(getDisplayValue(b))), lastUpdated: new Date() } as SettingsState));
      return { success: true, message: `"${getDisplayValue(trimmedName)}" added successfully.` };
    },
    updateInternal: (oldName: string, newName: string): { success: boolean, message?: string } => {
      const trimmedNewName = prepareValueForStorage(newName)!; // Encrypt if needed
      const oldNamePlain = getDisplayValue(oldName); // Decrypt for comparison
      const newNamePlain = getDisplayValue(trimmedNewName);

      if (!newNamePlain) {
        return { success: false, message: `${capitalizedItemName} name cannot be empty.` };
      }
      const currentItems = get()[itemName] as string[];
      if (oldNamePlain.toLowerCase() === newNamePlain.toLowerCase() && oldNamePlain !== newNamePlain) {
         set((state) => ({
            ...state,
            [itemName]: [...currentItems.filter((item) => getDisplayValue(item).toLowerCase() !== oldNamePlain.toLowerCase()), trimmedNewName].sort((a,b) => getDisplayValue(a).localeCompare(getDisplayValue(b))),
            lastUpdated: new Date() 
        } as SettingsState));
        return { success: true, message: `"${newNamePlain}" updated successfully (case change).` };
      } else if (oldName === trimmedNewName) { // Comparing potentially prefixed values
          return { success: true, message: "No changes made."};
      } else if (currentItems.find(item => getDisplayValue(item).toLowerCase() === newNamePlain.toLowerCase() && item !== oldName)) {
        return { success: false, message: `This ${capitalizedItemName.toLowerCase()} already exists.` };
      }
      set((state) => ({
        ...state,
        [itemName]: [...currentItems.filter((item) => item !== oldName), trimmedNewName].sort((a,b) => getDisplayValue(a).localeCompare(getDisplayValue(b))),
        lastUpdated: new Date()
      } as SettingsState));
      return { success: true, message: `"${newNamePlain}" updated successfully.` };
    },
    deleteInternal: (name: string): void => { // name is already in stored format (potentially prefixed)
      set((state) => ({
        ...state,
        [itemName]: (get()[itemName] as string[]).filter((item) => item !== name),
        lastUpdated: new Date()
      } as SettingsState));
    },
  };
};

const settingsDateFields = ['lastUpdated'];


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
        lastUpdated: new Date(0), 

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
          const plainName = staffData.name.trim();
          if (!plainName) { 
            return { success: false, message: "Staff name cannot be empty." };
          }
          if (get().staffMembers.find(s => getDisplayValue(s.name).toLowerCase() === plainName.toLowerCase())) {
            return { success: false, message: `Staff member "${plainName}" already exists.` };
          }
          const newStaffMember: StaffMember = {
            name: prepareValueForStorage(plainName)!,
            role: prepareValueForStorage(staffData.role || 'Staff')!,
            id: generateId('staff'),
            lastUpdated: new Date(), 
            department: prepareOptionalValueForStorage(staffData.department),
            email: prepareOptionalValueForStorage(staffData.email),
            phone: prepareOptionalValueForStorage(staffData.phone),
          };
          set((state) => ({ ...state, staffMembers: [...state.staffMembers, newStaffMember].sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), lastUpdated: new Date() }));
          return { success: true, message: `"${plainName}" added successfully.`, data: newStaffMember };
        },
        updateStaffMember: (staffId, staffData) => {
          const plainName = staffData.name.trim();
          const plainRole = staffData.role.trim();
          if (!plainName || !plainRole) {
            return { success: false, message: "Staff name and role cannot be empty." };
          }
          const existingStaffByName = get().staffMembers.find(s => getDisplayValue(s.name).toLowerCase() === plainName.toLowerCase() && s.id !== staffId);
          if (existingStaffByName) {
            return { success: false, message: `Another staff member with the name "${plainName}" already exists.` };
          }
          let updatedStaffMember: StaffMember | undefined;
          set((state) => {
            const newStaffMembers = state.staffMembers.map((s) => {
              if (s.id === staffId) {
                updatedStaffMember = { 
                    ...s, 
                    name: prepareValueForStorage(plainName)!, 
                    role: prepareValueForStorage(plainRole)!,
                    department: prepareOptionalValueForStorage(staffData.department),
                    email: prepareOptionalValueForStorage(staffData.email),
                    phone: prepareOptionalValueForStorage(staffData.phone),
                    lastUpdated: new Date(), 
                 };
                return updatedStaffMember;
              }
              return s;
            }).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name)));
            return { ...state, staffMembers: newStaffMembers, lastUpdated: new Date() };
          });
           return { success: true, message: `"${plainName}" updated successfully.`, data: updatedStaffMember };
        },
        deleteStaffMember: (staffId) => {
          set((state) => ({
            ...state,
            staffMembers: state.staffMembers.filter((s) => s.id !== staffId),
            lastUpdated: new Date()
          }));
        },
        deleteMultipleStaffMembers: (staffIds) => {
          set((state) => ({
            ...state,
            staffMembers: state.staffMembers.filter((s) => !staffIds.includes(s.id)),
            lastUpdated: new Date()
          }));
        },
        getStaffMemberById: (staffId: string) => {
          return get().staffMembers.find(s => s.id === staffId);
        },

        addGrade: (gradeData) => {
          const plainName = gradeData.name.trim();
          if (!plainName) {
            return { success: false, message: "Grade/Class name cannot be empty." };
          }
           if (get().grades.find(g => getDisplayValue(g.name).toLowerCase() === plainName.toLowerCase())) {
            return { success: false, message: `Grade/Class "${plainName}" already exists.` };
          }
          const newGrade: Grade = {
            name: prepareValueForStorage(plainName)!,
            id: generateId('grade'),
            lastUpdated: new Date(), 
            teacherInCharge: prepareOptionalValueForStorage(gradeData.teacherInCharge),
          };
          set((state) => ({ ...state, grades: [...state.grades, newGrade].sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), lastUpdated: new Date() }));
          return { success: true, message: `"${plainName}" added successfully.`, data: newGrade };
        },
        updateGrade: (gradeId, gradeData) => {
          const plainName = gradeData.name.trim();
           if (!plainName) {
            return { success: false, message: "Grade/Class name cannot be empty." };
          }
          const existingGradeByName = get().grades.find(g => getDisplayValue(g.name).toLowerCase() === plainName.toLowerCase() && g.id !== gradeId);
          if (existingGradeByName) {
            return { success: false, message: `Another grade/class with the name "${plainName}" already exists.` };
          }
          let updatedGrade: Grade | undefined;
          set((state) => {
            const newGrades = state.grades.map((g) => {
                if (g.id === gradeId) {
                    updatedGrade = { 
                        ...g, 
                        name: prepareValueForStorage(plainName)!,
                        teacherInCharge: prepareOptionalValueForStorage(gradeData.teacherInCharge),
                        lastUpdated: new Date(), 
                    };
                    return updatedGrade;
                }
                return g;
            }).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name)));
            return { ...state, grades: newGrades, lastUpdated: new Date() };
        });
          return { success: true, message: `"${plainName}" updated successfully.`, data: updatedGrade };
        },
        deleteGrade: (gradeId) => {
          set((state) => ({
            ...state,
            grades: state.grades.filter((g) => g.id !== gradeId),
            lastUpdated: new Date()
          }));
        },
        deleteMultipleGrades: (gradeIds) => {
          set((state) => ({
            ...state,
            grades: state.grades.filter((g) => !gradeIds.includes(g.id)),
            lastUpdated: new Date()
          }));
        },
        getGradeById: (gradeId: string) => {
          return get().grades.find(g => g.id === gradeId);
        },
        
        setSettings: (settings) => set({
          categories: settings.categories.sort(),
          units: settings.units.sort(),
          suppliers: settings.suppliers.sort(),
          staffMembers: settings.staffMembers.map(s => ({...s, lastUpdated: s.lastUpdated ? new Date(s.lastUpdated) : new Date()})).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))),
          grades: settings.grades.map(g => ({...g, lastUpdated: g.lastUpdated ? new Date(g.lastUpdated) : new Date()})).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))),
          lastUpdated: settings.lastUpdated ? new Date(settings.lastUpdated) : new Date(),
        }),
      };
    },
    {
      name: 'settings-storage',
      storage: createJSONStorage(() => encryptedLocalStorage, {
        replacer: (key, value) => {
          if (settingsDateFields.includes(key) && value instanceof Date) {
            return value.toISOString();
          }
          // For arrays of objects, handle their date fields
          if (key === 'staffMembers' && Array.isArray(value)) {
            return value.map(member => ({
              ...member,
              lastUpdated: member.lastUpdated instanceof Date ? member.lastUpdated.toISOString() : member.lastUpdated,
            }));
          }
          if (key === 'grades' && Array.isArray(value)) {
            return value.map(grade => ({
              ...grade,
              lastUpdated: grade.lastUpdated instanceof Date ? grade.lastUpdated.toISOString() : grade.lastUpdated,
            }));
          }
          return value;
        },
        reviver: (key, value) => {
          if (settingsDateFields.includes(key) && typeof value === 'string') {
            const d = new Date(value);
            if (!isNaN(d.getTime())) return d;
          }
           if (key === 'staffMembers' && Array.isArray(value)) {
            return value.map((member: any) => {
              const revivedMember = { ...member };
              if (member.lastUpdated && typeof member.lastUpdated === 'string') {
                 const d = new Date(member.lastUpdated);
                if (!isNaN(d.getTime())) revivedMember.lastUpdated = d;
                else revivedMember.lastUpdated = new Date(0);
              } else if (!member.lastUpdated){
                 revivedMember.lastUpdated = new Date(0);
              }
              return revivedMember;
            });
          }
          if (key === 'grades' && Array.isArray(value)) {
            return value.map((grade: any) => {
               const revivedGrade = { ...grade };
              if (grade.lastUpdated && typeof grade.lastUpdated === 'string') {
                const d = new Date(grade.lastUpdated);
                if (!isNaN(d.getTime())) revivedGrade.lastUpdated = d;
                else revivedGrade.lastUpdated = new Date(0);
              } else if (!grade.lastUpdated) {
                revivedGrade.lastUpdated = new Date(0);
              }
              return revivedGrade;
            });
          }
          return value;
        },
      }),
      version: 1,
      migrate: (persistedState: unknown, version: number) => {
        // For now, we'll assume any persisted state is compatible
        // or it's okay for the reviver to handle it.
        // If you had older versions with different structures, you'd add migration logic here.
        console.log(`Migrating settings-storage from version ${version}`);
        return persistedState as SettingsState;
      },
    }
  )
);

