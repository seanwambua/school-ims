
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { StaffMember, Grade, Category, Unit, Supplier } from '@/lib/types';
import type { StaffFormValues, GradeFormValues, SimpleNameFormValues, SupplierFormValues } from '@/lib/schemas';
import { generateId, getDisplayValue } from '../utils';
// Removed encryptedLocalStorage
// import { encryptedLocalStorage } from '@/lib/encryptedStateStorage';

const settingsDateFields = ['createdAt', 'updatedAt'];

interface SettingsState {
  categories: Category[];
  units: Unit[];
  staffMembers: StaffMember[];
  grades: Grade[];
  suppliers: Supplier[];
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;

  fetchCategories: () => Promise<void>;
  addCategory: (categoryData: SimpleNameFormValues) => Promise<Category | null>;
  updateCategory: (categoryId: string, categoryData: SimpleNameFormValues) => Promise<boolean>;
  deleteCategory: (categoryId: string) => Promise<boolean>;
  getCategoryById: (categoryId: string) => Category | undefined;

  fetchUnits: () => Promise<void>;
  addUnit: (unitData: SimpleNameFormValues) => Promise<{ success: boolean, data?: Unit | null, message?: string }>;
  updateUnit: (unitId: string, unitData: SimpleNameFormValues) => Promise<boolean>;
  deleteUnit: (unitId: string) => Promise<boolean>;
  getUnitById: (unitId: string) => Unit | undefined;

  fetchSuppliers: () => Promise<void>;
  addSupplier: (supplierData: SupplierFormValues) => Promise<Supplier | null>;
  updateSupplier: (supplierId: string, supplierData: SupplierFormValues) => Promise<boolean>;
  deleteSupplier: (supplierId: string) => Promise<boolean>;
  getSupplierById: (supplierId: string) => Supplier | undefined;

  fetchStaffMembers: () => Promise<void>;
  addStaffMember: (staffData: StaffFormValues) => { success: boolean, data?: StaffMember | null, message?: string };
  updateStaffMember: (staffId: string, staffData: Partial<StaffFormValues>) => Promise<boolean>;
  deleteStaffMember: (staffId: string) => Promise<boolean>;
  deleteMultipleStaffMembers: (staffIds: string[]) => Promise<boolean>;
  getStaffMemberById: (staffId: string) => StaffMember | undefined;

  fetchGrades: () => Promise<void>;
  addGrade: (gradeData: GradeFormValues) => Promise<Grade | null>;
  updateGrade: (gradeId: string, gradeData: Partial<GradeFormValues>) => Promise<boolean>;
  deleteGrade: (gradeId: string) => Promise<boolean>;
  deleteMultipleGrades: (gradeIds: string[]) => Promise<boolean>;
  getGradeById: (gradeId: string) => Grade | undefined;

  setSettings: (settings: Partial<Omit<SettingsState, 'isLoading' | 'error' | 'lastUpdated' | 'fetchCategories' | 'addCategory' | 'updateCategory' | 'deleteCategory' | 'getCategoryById' | 'fetchUnits' | 'addUnit' | 'updateUnit' | 'deleteUnit' | 'getUnitById' | 'fetchSuppliers' | 'addSupplier' | 'updateSupplier' | 'deleteSupplier' | 'getSupplierById' | 'fetchStaffMembers' | 'addStaffMember' | 'updateStaffMember' | 'deleteStaffMember' | 'deleteMultipleStaffMembers' | 'getStaffMemberById' | 'fetchGrades' | 'addGrade' | 'updateGrade' | 'deleteGrade' | 'deleteMultipleGrades' | 'getGradeById' | 'setSettings' >>) => void;
}


export const useSettingsStore = create(
  persist<SettingsState>(
    (set, get) => ({
      categories: [],
      units: [],
      staffMembers: [],
      grades: [],
      suppliers: [],
      isLoading: false,
      error: null,
      lastUpdated: null,

      fetchCategories: async () => set({ isLoading: false, lastUpdated: new Date() }),
      addCategory: async (categoryData) => {
        try {
          const newCategory: Category = {
            id: generateId('cat'),
            name: categoryData.name,
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          set(state => ({ categories: [...state.categories, newCategory].sort((a,b)=> getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), lastUpdated: new Date(), error: null }));
          return newCategory;
        } catch (e) { console.error("Error adding category:", e); set({ error: "Failed to add category"}); return null; }
      },
      updateCategory: async (categoryId, categoryData) => {
        try {
          set(state => ({ categories: state.categories.map(c => c.id === categoryId ? { ...c, ...categoryData, updatedAt: new Date() } : c).sort((a,b)=> getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), lastUpdated: new Date(), error: null }));
          return true;
        } catch (e) { console.error("Error updating category:", e); set({ error: "Failed to update category"}); return false; }
      },
      deleteCategory: async (categoryId) => {
         try {
          set(state => ({ categories: state.categories.filter(c => c.id !== categoryId), lastUpdated: new Date(), error: null }));
          return true;
        } catch (e) { console.error("Error deleting category:", e); set({ error: "Failed to delete category"}); return false; }
      },
      getCategoryById: (categoryId: string) => get().categories.find(c => c.id === categoryId),

      fetchUnits: async () => set({ isLoading: false, lastUpdated: new Date() }),
      addUnit: async (unitData) => {
        try {
          const newUnit: Unit = {
            id: generateId('unit'),
            name: unitData.name,
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          set(state => ({ units: [...state.units, newUnit].sort((a,b)=> getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), lastUpdated: new Date(), error: null }));
          return { success: true, data: newUnit };
        } catch (e) { 
          const message = e instanceof Error ? e.message : "Failed to add unit";
          console.error("Error adding unit:", e); 
          set({ error: message }); 
          return { success: false, message };
        }
      },
      updateUnit: async (unitId, unitData) => {
        try {
          set(state => ({ units: state.units.map(u => u.id === unitId ? { ...u, ...unitData, updatedAt: new Date() } : u).sort((a,b)=> getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), lastUpdated: new Date(), error: null }));
          return true;
        } catch (e) { console.error("Error updating unit:", e); set({ error: "Failed to update unit"}); return false; }
      },
      deleteUnit: async (unitId) => {
        try {
          set(state => ({ units: state.units.filter(u => u.id !== unitId), lastUpdated: new Date(), error: null }));
          return true;
        } catch (e) { console.error("Error deleting unit:", e); set({ error: "Failed to delete unit"}); return false; }
      },
      getUnitById: (unitId: string) => get().units.find(u => u.id === unitId),

      fetchSuppliers: async () => set({ isLoading: false, lastUpdated: new Date() }),
      addSupplier: async (supplierData) => {
         try {
          const newSupplier: Supplier = {
            id: generateId('sup'),
            ...supplierData, // Spreads name, contactName, contactEmail, contactPhone
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          set(state => ({ suppliers: [...state.suppliers, newSupplier].sort((a,b)=> getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), lastUpdated: new Date(), error: null }));
          return newSupplier;
        } catch (e) { console.error("Error adding supplier:", e); set({ error: "Failed to add supplier"}); return null; }
      },
      updateSupplier: async (supplierId, supplierData) => {
        try {
          set(state => ({ suppliers: state.suppliers.map(s => s.id === supplierId ? { ...s, ...supplierData, updatedAt: new Date() } : s).sort((a,b)=> getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), lastUpdated: new Date(), error: null }));
          return true;
        } catch (e) { console.error("Error updating supplier:", e); set({ error: "Failed to update supplier"}); return false; }
      },
      deleteSupplier: async (supplierId) => {
         try {
          set(state => ({ suppliers: state.suppliers.filter(s => s.id !== supplierId), lastUpdated: new Date(), error: null }));
          return true;
        } catch (e) { console.error("Error deleting supplier:", e); set({ error: "Failed to delete supplier"}); return false; }
      },
      getSupplierById: (supplierId: string) => get().suppliers.find(s => s.id === supplierId),

      fetchStaffMembers: async () => set({ isLoading: false, lastUpdated: new Date() }),
      addStaffMember: (staffData) => {
        try {
          const newStaff: StaffMember = {
            id: generateId('staff'),
            ...staffData,
            userId: staffData.email || generateId('user'),
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          set(state => ({ staffMembers: [...state.staffMembers, newStaff].sort((a,b)=> getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), lastUpdated: new Date(), error: null }));
          return { success: true, data: newStaff };
        } catch (e) { 
            const errorMessage = e instanceof Error ? e.message : "Failed to add staff member";
            console.error("Error adding staff member:", e); 
            set({ error: errorMessage }); 
            return { success: false, message: errorMessage }; 
        }
      },
      updateStaffMember: async (staffId, staffData) => {
         try {
          set(state => ({ staffMembers: state.staffMembers.map(s => s.id === staffId ? { ...s, ...staffData, updatedAt: new Date() } : s).sort((a,b)=> getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), lastUpdated: new Date(), error: null }));
          return true;
        } catch (e) { console.error("Error updating staff member:", e); set({ error: "Failed to update staff member"}); return false; }
      },
      deleteStaffMember: async (staffId) => {
        try {
          set(state => ({ staffMembers: state.staffMembers.filter(s => s.id !== staffId), lastUpdated: new Date(), error: null }));
          return true;
        } catch (e) { console.error("Error deleting staff member:", e); set({ error: "Failed to delete staff member"}); return false; }
      },
      deleteMultipleStaffMembers: async (staffIds) => {
        try {
          set(state => ({ staffMembers: state.staffMembers.filter(s => !staffIds.includes(s.id)), lastUpdated: new Date(), error: null }));
          return true;
        } catch (e) { console.error("Error deleting multiple staff members:", e); set({ error: "Failed to delete multiple staff members"}); return false; }
      },
      getStaffMemberById: (staffId: string) => get().staffMembers.find(s => s.id === staffId),

      fetchGrades: async () => set({ isLoading: false, lastUpdated: new Date() }),
      addGrade: async (gradeData) => {
        try {
          const newGrade: Grade = {
            id: generateId('grade'),
            ...gradeData,
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          set(state => ({ grades: [...state.grades, newGrade].sort((a,b)=> getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), lastUpdated: new Date(), error: null }));
          return newGrade;
        } catch (e) { console.error("Error adding grade:", e); set({ error: "Failed to add grade"}); return null; }
      },
      updateGrade: async (gradeId, gradeData) => {
        try {
          set(state => ({ grades: state.grades.map(g => g.id === gradeId ? { ...g, ...gradeData, updatedAt: new Date() } : g).sort((a,b)=> getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), lastUpdated: new Date(), error: null }));
          return true;
        } catch (e) { console.error("Error updating grade:", e); set({ error: "Failed to update grade"}); return false; }
      },
      deleteGrade: async (gradeId) => {
        try {
          set(state => ({ grades: state.grades.filter(g => g.id !== gradeId), lastUpdated: new Date(), error: null }));
          return true;
        } catch (e) { console.error("Error deleting grade:", e); set({ error: "Failed to delete grade"}); return false; }
      },
      deleteMultipleGrades: async (gradeIds) => {
        try {
          set(state => ({ grades: state.grades.filter(g => !gradeIds.includes(g.id)), lastUpdated: new Date(), error: null }));
          return true;
        } catch (e) { console.error("Error deleting multiple grades:", e); set({ error: "Failed to delete multiple grades"}); return false; }
      },
      getGradeById: (gradeId: string) => get().grades.find(g => g.id === gradeId),

      setSettings: (settings) => set(state => ({
        ...state,
        ...settings,
        lastUpdated: new Date()
      })),
    }),
    {
      name: 'settings-storage',
      storage: createJSONStorage(() => localStorage, { // Changed to localStorage directly
        replacer: (key, value) => {
          if (settingsDateFields.includes(key) && value instanceof Date) {
            return value.toISOString();
          }
          ['categories', 'units', 'staffMembers', 'grades', 'suppliers'].forEach(arrayKey => {
            if (key === arrayKey && Array.isArray(value)) {
              return value.map(item => {
                const serializedItem = { ...item };
                settingsDateFields.forEach(dateKey => {
                   if (item[dateKey] instanceof Date) {
                    serializedItem[dateKey] = item[dateKey].toISOString();
                  }
                });
                return serializedItem;
              });
            }
          });
          return value;
        },
        reviver: (key, value) => {
          if (settingsDateFields.includes(key) && typeof value === 'string') {
            const d = new Date(value);
            if (!isNaN(d.getTime())) return d;
          }
           ['categories', 'units', 'staffMembers', 'grades', 'suppliers'].forEach(arrayKey => {
            if (key === arrayKey && Array.isArray(value)) {
              return value.map((item: any) => {
                const revivedItem = { ...item };
                settingsDateFields.forEach(dateKey => {
                  if (item[dateKey] && typeof item[dateKey] === 'string') {
                    const d = new Date(item[dateKey]);
                    if (!isNaN(d.getTime())) revivedItem[dateKey] = d;
                    else revivedItem[dateKey] = new Date(0);
                  } else if (!item[dateKey]) {
                     revivedItem[dateKey] = new Date(0);
                  }
                });
                return revivedItem;
              });
            }
          });
          return value;
        },
      }),
      version: 4, // Incremented version
       migrate: (persistedState: unknown, version: number) => {
        console.log(`Migrating settings-storage from version ${version} to 4 (encryption removed).`);
        return persistedState as SettingsState;
      },
    }
  )
);

if (typeof window !== 'undefined') {
  useSettingsStore.getState().fetchCategories();
  useSettingsStore.getState().fetchUnits();
  useSettingsStore.getState().fetchSuppliers();
  useSettingsStore.getState().fetchStaffMembers();
  useSettingsStore.getState().fetchGrades();
}
