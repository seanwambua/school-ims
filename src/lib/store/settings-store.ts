
import { create } from 'zustand';
import type { StaffMember as PrismaStaffMember, Grade as PrismaGrade, Category as PrismaCategory, Unit as PrismaUnit, Supplier as PrismaSupplier } from '@prisma/client';
import type { StaffMember, Grade, Category, Unit, Supplier } from '@/lib/types';
import type { StaffFormValues, GradeFormValues, SimpleNameFormValues, SupplierFormValues } from '@/lib/schemas';
import { getDisplayValue } from '../utils';
import { processApiCategory, processApiUnit, processApiSupplier, processApiStaff, processApiGrade } from '../api/apiUtils';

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
  addUnit: (unitData: SimpleNameFormValues) => Promise<Unit | null>;
  updateUnit: (unitId: string, unitData: SimpleNameFormValues) => Promise<boolean>;
  deleteUnit: (unitId: string) => Promise<boolean>;
  getUnitById: (unitId: string) => Unit | undefined;

  fetchSuppliers: () => Promise<void>;
  addSupplier: (supplierData: SupplierFormValues) => Promise<Supplier | null>;
  updateSupplier: (supplierId: string, supplierData: SupplierFormValues) => Promise<boolean>;
  deleteSupplier: (supplierId: string) => Promise<boolean>;
  getSupplierById: (supplierId: string) => Supplier | undefined;

  fetchStaffMembers: () => Promise<void>;
  addStaffMember: (staffData: StaffFormValues) => Promise<StaffMember | null>;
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


export const useSettingsStore = create<SettingsState>(
    (set, get) => ({
      categories: [],
      units: [],
      staffMembers: [],
      grades: [],
      suppliers: [],
      isLoading: false,
      error: null,
      lastUpdated: null,

      fetchCategories: async () => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch('/api/settings/categories');
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Failed to fetch categories' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
          }
          const data = await response.json();
          set({ categories: data.map(processApiCategory).sort((a: Category,b: Category) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), isLoading: false, lastUpdated: new Date() });
        } catch (error: any) {
          set({ isLoading: false, error: error.message, lastUpdated: new Date()});
        }
      },
      addCategory: async (categoryData) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch('/api/settings/categories', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(categoryData),
          });
          if (!response.ok) {
            const errData = await response.json().catch(() => ({ message: 'Failed to add category' }));
            throw new Error(errData.message || 'Failed to add category');
          }
          const newCategory = await response.json();
          const processed = processApiCategory(newCategory);
          set(state => ({ categories: [...state.categories, processed].sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), isLoading: false, error: null, lastUpdated: new Date() }));
          return processed;
        } catch (error: any) {
            console.error("Error adding category:", error);
            set({isLoading: false, error: error.message, lastUpdated: new Date()});
            return null;
        }
      },
      updateCategory: async (categoryId, categoryData) => {
        set({ isLoading: true, error: null });
         try {
          const response = await fetch(`/api/settings/categories/${categoryId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(categoryData),
          });
          if (!response.ok) {
            const errData = await response.json().catch(() => ({ message: 'Failed to update category' }));
            throw new Error(errData.message || 'Failed to update category');
          }
          const updatedCategory = await response.json();
          const processed = processApiCategory(updatedCategory);
          set(state => ({ categories: state.categories.map(c => c.id === categoryId ? processed : c).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), isLoading: false, error: null, lastUpdated: new Date() }));
          return true;
        } catch (error: any) {
            console.error("Error updating category:", error);
            set({isLoading: false, error: error.message, lastUpdated: new Date()});
            return false;
        }
      },
      deleteCategory: async (categoryId) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch(`/api/settings/categories/${categoryId}`, { method: 'DELETE' });
          if (!response.ok) {
             const errData = await response.json().catch(() => ({ message: 'Failed to delete category' }));
            throw new Error(errData.message || 'Failed to delete category');
          }
          set(state => ({ categories: state.categories.filter(c => c.id !== categoryId), isLoading: false, error: null, lastUpdated: new Date() }));
          return true;
        } catch (error: any) {
            console.error("Error deleting category:", error);
            set({isLoading: false, error: error.message, lastUpdated: new Date()});
            return false;
        }
      },
      getCategoryById: (categoryId: string) => get().categories.find(c => c.id === categoryId),

      fetchUnits: async () => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch('/api/settings/units');
          if (!response.ok) {
             const errorData = await response.json().catch(() => ({ message: 'Failed to fetch units' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
          }
          const data = await response.json();
          set({ units: data.map(processApiUnit).sort((a:Unit,b:Unit) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), isLoading: false, error: null, lastUpdated: new Date() });
        } catch (error: any) {
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
        }
      },
      addUnit: async (unitData) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch('/api/settings/units', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(unitData),
          });
          if (!response.ok) { const errData = await response.json().catch(() => ({ message: 'Failed to add unit' })); throw new Error(errData.message || 'Failed to add unit');}
          const newUnit = await response.json();
          const processed = processApiUnit(newUnit);
          set(state => ({ units: [...state.units, processed].sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), isLoading: false, error: null, lastUpdated: new Date() }));
          return processed;
        } catch (error: any) {
            console.error("Error adding unit:", error);
            set({isLoading: false, error: error.message, lastUpdated: new Date()});
            return null;
        }
      },
      updateUnit: async (unitId, unitData) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch(`/api/settings/units/${unitId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(unitData),
          });
          if (!response.ok) { const errData = await response.json().catch(() => ({ message: 'Failed to update unit' })); throw new Error(errData.message || 'Failed to update unit');}
          const updatedUnit = await response.json();
          const processed = processApiUnit(updatedUnit);
          set(state => ({ units: state.units.map(u => u.id === unitId ? processed : u).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), isLoading: false, error: null, lastUpdated: new Date() }));
          return true;
        } catch (error: any) {
            console.error("Error updating unit:", error);
            set({isLoading: false, error: error.message, lastUpdated: new Date()});
            return false;
        }
      },
      deleteUnit: async (unitId) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch(`/api/settings/units/${unitId}`, { method: 'DELETE' });
          if (!response.ok) { const errData = await response.json().catch(() => ({ message: 'Failed to delete unit' })); throw new Error(errData.message || 'Failed to delete unit');}
          set(state => ({ units: state.units.filter(u => u.id !== unitId), isLoading: false, error: null, lastUpdated: new Date() }));
          return true;
        } catch (error: any) {
            console.error("Error deleting unit:", error);
            set({isLoading: false, error: error.message, lastUpdated: new Date()});
            return false;
        }
      },
      getUnitById: (unitId: string) => get().units.find(u => u.id === unitId),

      fetchSuppliers: async () => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch('/api/settings/suppliers');
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Failed to fetch suppliers' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
          }
          const data = await response.json();
          set({ suppliers: data.map(processApiSupplier).sort((a:Supplier,b:Supplier) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), isLoading: false, error: null, lastUpdated: new Date() });
        } catch (error: any) {
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
        }
      },
      addSupplier: async (supplierData) => {
        set({ isLoading: true, error: null });
         try {
          const response = await fetch('/api/settings/suppliers', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(supplierData),
          });
          if (!response.ok) { const errData = await response.json().catch(() => ({ message: 'Failed to add supplier' })); throw new Error(errData.message || 'Failed to add supplier');}
          const newSupplier = await response.json();
          const processed = processApiSupplier(newSupplier);
          set(state => ({ suppliers: [...state.suppliers, processed].sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), isLoading: false, error: null, lastUpdated: new Date() }));
          return processed;
        } catch (error: any) {
            console.error("Error adding supplier:", error);
            set({isLoading: false, error: error.message, lastUpdated: new Date()});
            return null;
        }
      },
      updateSupplier: async (supplierId, supplierData) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch(`/api/settings/suppliers/${supplierId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(supplierData),
          });
          if (!response.ok) { const errData = await response.json().catch(() => ({ message: 'Failed to update supplier' })); throw new Error(errData.message || 'Failed to update supplier');}
          const updatedSupplier = await response.json();
          const processed = processApiSupplier(updatedSupplier);
          set(state => ({ suppliers: state.suppliers.map(s => s.id === supplierId ? processed : s).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), isLoading: false, error: null, lastUpdated: new Date() }));
          return true;
        } catch (error: any) {
            console.error("Error updating supplier:", error);
            set({isLoading: false, error: error.message, lastUpdated: new Date()});
            return false;
        }
      },
      deleteSupplier: async (supplierId) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch(`/api/settings/suppliers/${supplierId}`, { method: 'DELETE' });
          if (!response.ok) { const errData = await response.json().catch(() => ({ message: 'Failed to delete supplier' })); throw new Error(errData.message || 'Failed to delete supplier');}
          set(state => ({ suppliers: state.suppliers.filter(s => s.id !== supplierId), isLoading: false, error: null, lastUpdated: new Date() }));
          return true;
        } catch (error: any) {
            console.error("Error deleting supplier:", error);
            set({isLoading: false, error: error.message, lastUpdated: new Date()});
            return false;
        }
      },
      getSupplierById: (supplierId: string) => get().suppliers.find(s => s.id === supplierId),

      fetchStaffMembers: async () => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch('/api/settings/staff');
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Failed to fetch staff members' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
          }
          const data = await response.json();
          set({ staffMembers: data.map(processApiStaff).sort((a:StaffMember,b:StaffMember) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), isLoading: false, error: null, lastUpdated: new Date() });
        } catch (error: any) {
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
        }
      },
      addStaffMember: async (staffData) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch('/api/settings/staff', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(staffData),
          });
          if (!response.ok) { const errData = await response.json().catch(() => ({ message: 'Failed to add staff member' })); throw new Error(errData.message || 'Failed to add staff member');}
          const newStaff = await response.json();
          const processed = processApiStaff(newStaff);
          set(state => ({ staffMembers: [...state.staffMembers, processed].sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), isLoading: false, error: null, lastUpdated: new Date() }));
          return processed;
        } catch (error: any) {
            console.error("Error adding staff member:", error);
            set({isLoading: false, error: error.message, lastUpdated: new Date()});
            return null;
        }
      },
      updateStaffMember: async (staffId, staffData) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch(`/api/settings/staff/${staffId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(staffData),
          });
          if (!response.ok) { const errData = await response.json().catch(() => ({ message: 'Failed to update staff member' })); throw new Error(errData.message || 'Failed to update staff member');}
          const updatedStaff = await response.json();
          const processed = processApiStaff(updatedStaff);
          set(state => ({ staffMembers: state.staffMembers.map(s => s.id === staffId ? processed : s).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), isLoading: false, error: null, lastUpdated: new Date() }));
          return true;
        } catch (error: any) {
            console.error("Error updating staff member:", error);
            set({isLoading: false, error: error.message, lastUpdated: new Date()});
            return false;
        }
      },
      deleteStaffMember: async (staffId) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch(`/api/settings/staff/${staffId}`, { method: 'DELETE' });
          if (!response.ok) { const errData = await response.json().catch(() => ({ message: 'Failed to delete staff member' })); throw new Error(errData.message || 'Failed to delete staff member');}
          set(state => ({ staffMembers: state.staffMembers.filter(s => s.id !== staffId), isLoading: false, error: null, lastUpdated: new Date() }));
          return true;
        } catch (error: any) {
            console.error("Error deleting staff member:", error);
            set({isLoading: false, error: error.message, lastUpdated: new Date()});
            return false;
        }
      },
      deleteMultipleStaffMembers: async (staffIds) => {
        set({ isLoading: true, error: null });
        let allSuccessful = true;
        let successfullyDeletedIds: string[] = [];
        let cumulativeError = "";
        for (const staffId of staffIds) {
          try {
            const response = await fetch(`/api/settings/staff/${staffId}`, { method: 'DELETE' });
            if (!response.ok) {
              allSuccessful = false;
              const errorData = await response.json().catch(() => ({ message: `Failed to delete staff ID ${staffId}`}));
              cumulativeError += (cumulativeError ? "; " : "") + (errorData.message || `HTTP error ${response.status} for staff ID ${staffId}`);
            } else {
              successfullyDeletedIds.push(staffId);
            }
          } catch (error: any) {
            allSuccessful = false;
            cumulativeError += (cumulativeError ? "; " : "") + `Error deleting staff ID ${staffId}: ${error.message}`;
          }
        }
         if(successfullyDeletedIds.length > 0){
            set(state => ({ staffMembers: state.staffMembers.filter(s => !successfullyDeletedIds.includes(s.id))}));
        }
        set({ isLoading: false, error: cumulativeError || null, lastUpdated: new Date() });
        return allSuccessful;
      },
      getStaffMemberById: (staffId: string) => get().staffMembers.find(s => s.id === staffId),

      fetchGrades: async () => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch('/api/settings/grades');
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Failed to fetch grades' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
          }
          const data = await response.json();
          set({ grades: data.map(processApiGrade).sort((a:Grade,b:Grade) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), isLoading: false, error: null, lastUpdated: new Date() });
        } catch (error: any) {
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
        }
      },
      addGrade: async (gradeData) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch('/api/settings/grades', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(gradeData),
          });
          if (!response.ok) { const errData = await response.json().catch(() => ({ message: 'Failed to add grade' })); throw new Error(errData.message || 'Failed to add grade');}
          const newGrade = await response.json();
          const processed = processApiGrade(newGrade);
          set(state => ({
            grades: [...state.grades, processed].sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))),
            isLoading: false,
            error: null,
            lastUpdated: new Date()
          }));
          return processed;
        } catch (error: any) {
          console.error("Error adding grade:", error);
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
          return null;
        }
      },
      updateGrade: async (gradeId, gradeData) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch(`/api/settings/grades/${gradeId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(gradeData),
          });
          if (!response.ok) { const errData = await response.json().catch(() => ({ message: 'Failed to update grade' })); throw new Error(errData.message || 'Failed to update grade');}
          const updatedGrade = await response.json();
          const processed = processApiGrade(updatedGrade);
          set(state => ({
            grades: state.grades.map(g => g.id === gradeId ? processed : g).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))),
            isLoading: false,
            error: null,
            lastUpdated: new Date()
          }));
          return true;
        } catch (error: any) {
           console.error("Error updating grade:", error);
           set({ isLoading: false, error: error.message, lastUpdated: new Date() });
           return false;
        }
      },
      deleteGrade: async (gradeId) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch(`/api/settings/grades/${gradeId}`, { method: 'DELETE' });
          if (!response.ok) { const errData = await response.json().catch(() => ({ message: 'Failed to delete grade' })); throw new Error(errData.message || 'Failed to delete grade');}
          set(state => ({ grades: state.grades.filter(g => g.id !== gradeId), isLoading: false, error: null, lastUpdated: new Date() }));
          return true;
        } catch (error: any) {
          console.error("Error deleting grade:", error);
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
          return false;
        }
      },
      deleteMultipleGrades: async (gradeIds) => {
        set({ isLoading: true, error: null });
        let allSuccessful = true;
        let successfullyDeletedIds: string[] = [];
        let cumulativeError = "";
        for (const gradeId of gradeIds) {
          try {
            const response = await fetch(`/api/settings/grades/${gradeId}`, { method: 'DELETE' });
            if (!response.ok) {
              allSuccessful = false;
              const errorData = await response.json().catch(() => ({ message: `Failed to delete grade ID ${gradeId}`}));
              cumulativeError += (cumulativeError ? "; " : "") + (errorData.message || `HTTP error ${response.status} for grade ID ${gradeId}`);
            } else {
              successfullyDeletedIds.push(gradeId);
            }
          } catch (error: any) {
            allSuccessful = false;
            cumulativeError += (cumulativeError ? "; " : "") + `Error deleting grade ID ${gradeId}: ${error.message}`;
          }
        }
         if(successfullyDeletedIds.length > 0){
            set(state => ({ grades: state.grades.filter(g => !successfullyDeletedIds.includes(g.id)) }));
        }
        set({ isLoading: false, error: cumulativeError || null, lastUpdated: new Date() });
        return allSuccessful;
      },
      getGradeById: (gradeId: string) => get().grades.find(g => g.id === gradeId),

      setSettings: (settings) => set(state => ({
        ...state,
        ...settings,
        categories: settings.categories ? settings.categories.map(processApiCategory).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))) : state.categories,
        units: settings.units ? settings.units.map(processApiUnit).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))) : state.units,
        suppliers: settings.suppliers ? settings.suppliers.map(processApiSupplier).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))) : state.suppliers,
        staffMembers: settings.staffMembers ? settings.staffMembers.map(processApiStaff).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))) : state.staffMembers,
        grades: settings.grades ? settings.grades.map(processApiGrade).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))) : state.grades,
        lastUpdated: new Date()
      })),
    })
);

if (typeof window !== 'undefined') {
  useSettingsStore.getState().fetchCategories();
  useSettingsStore.getState().fetchUnits();
  useSettingsStore.getState().fetchSuppliers();
  useSettingsStore.getState().fetchStaffMembers();
  useSettingsStore.getState().fetchGrades();
}
