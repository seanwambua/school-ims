
import { create } from 'zustand';
import type { StaffMember, Grade, Category, Unit, Supplier } from '@prisma/client';
import { generateId } from '@/lib/utils';
import type { StaffFormValues, GradeFormValues, SimpleNameFormValues } from '@/lib/schemas';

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
  addSupplier: (supplierData: SimpleNameFormValues) => Promise<Supplier | null>;
  updateSupplier: (supplierId: string, supplierData: SimpleNameFormValues) => Promise<boolean>;
  deleteSupplier: (supplierId: string) => Promise<boolean>;
  getSupplierById: (supplierId: string) => Supplier | undefined;
  
  // Staff and Grade methods remain similar but will call APIs
  fetchStaffMembers: () => Promise<void>;
  addStaffMember: (staffData: StaffFormValues) => Promise<StaffMember | null>;
  updateStaffMember: (staffId: string, staffData: StaffFormValues) => Promise<boolean>;
  deleteStaffMember: (staffId: string) => Promise<boolean>;
  deleteMultipleStaffMembers: (staffIds: string[]) => Promise<boolean>;
  getStaffMemberById: (staffId: string) => StaffMember | undefined;

  fetchGrades: () => Promise<void>;
  addGrade: (gradeData: GradeFormValues) => Promise<Grade | null>;
  updateGrade: (gradeId: string, gradeData: GradeFormValues) => Promise<boolean>;
  deleteGrade: (gradeId: string) => Promise<boolean>;
  deleteMultipleGrades: (gradeIds: string[]) => Promise<boolean>;
  getGradeById: (gradeId: string) => Grade | undefined;

  setSettings: (settings: Partial<Omit<SettingsState, 'isLoading' | 'error' | 'lastUpdated' | 'fetchCategories' | 'addCategory' | 'updateCategory' | 'deleteCategory' | 'getCategoryById' | 'fetchUnits' | 'addUnit' | 'updateUnit' | 'deleteUnit' | 'getUnitById' | 'fetchSuppliers' | 'addSupplier' | 'updateSupplier' | 'deleteSupplier' | 'getSupplierById' | 'fetchStaffMembers' | 'addStaffMember' | 'updateStaffMember' | 'deleteStaffMember' | 'deleteMultipleStaffMembers' | 'getStaffMemberById' | 'fetchGrades' | 'addGrade' | 'updateGrade' | 'deleteGrade' | 'deleteMultipleGrades' | 'getGradeById' | 'setSettings' >>) => void;
}

const processApiCategory = (cat: any): Category => ({ ...cat, createdAt: new Date(cat.createdAt), updatedAt: new Date(cat.updatedAt) });
const processApiUnit = (unit: any): Unit => ({ ...unit, createdAt: new Date(unit.createdAt), updatedAt: new Date(unit.updatedAt) });
const processApiSupplier = (sup: any): Supplier => ({ ...sup, createdAt: new Date(sup.createdAt), updatedAt: new Date(sup.updatedAt) });
const processApiStaff = (staff: any): StaffMember => ({ ...staff, createdAt: new Date(staff.createdAt), lastUpdated: new Date(staff.lastUpdated) });
const processApiGrade = (grade: any): Grade => ({ ...grade, createdAt: new Date(grade.createdAt), lastUpdated: new Date(grade.lastUpdated) });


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
          if (!response.ok) throw new Error('Failed to fetch categories');
          const data = await response.json();
          set({ categories: data.map(processApiCategory).sort((a: Category,b: Category) => a.name.localeCompare(b.name)), isLoading: false, lastUpdated: new Date() });
        } catch (error: any) {
          set({ isLoading: false, error: error.message });
        }
      },
      addCategory: async (categoryData) => {
        try {
          const response = await fetch('/api/settings/categories', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(categoryData),
          });
          if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.message || 'Failed to add category');
          }
          const newCategory = await response.json();
          const processed = processApiCategory(newCategory);
          set(state => ({ categories: [...state.categories, processed].sort((a,b) => a.name.localeCompare(b.name)), lastUpdated: new Date() }));
          return processed;
        } catch (error: any) { console.error(error); return null; }
      },
      updateCategory: async (categoryId, categoryData) => {
         try {
          const response = await fetch(`/api/settings/categories/${categoryId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(categoryData),
          });
          if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.message || 'Failed to update category');
          }
          const updatedCategory = await response.json();
          const processed = processApiCategory(updatedCategory);
          set(state => ({ categories: state.categories.map(c => c.id === categoryId ? processed : c).sort((a,b) => a.name.localeCompare(b.name)), lastUpdated: new Date() }));
          return true;
        } catch (error: any) { console.error(error); return false; }
      },
      deleteCategory: async (categoryId) => {
        try {
          const response = await fetch(`/api/settings/categories/${categoryId}`, { method: 'DELETE' });
          if (!response.ok) {
             const errData = await response.json();
            throw new Error(errData.message || 'Failed to delete category');
          }
          set(state => ({ categories: state.categories.filter(c => c.id !== categoryId), lastUpdated: new Date() }));
          return true;
        } catch (error: any) { console.error(error); return false; }
      },
      getCategoryById: (categoryId: string) => get().categories.find(c => c.id === categoryId),

      fetchUnits: async () => { /* Similar to fetchCategories */ 
        set({ isLoading: true, error: null });
        try {
          const response = await fetch('/api/settings/units');
          if (!response.ok) throw new Error('Failed to fetch units');
          const data = await response.json();
          set({ units: data.map(processApiUnit).sort((a:Unit,b:Unit) => a.name.localeCompare(b.name)), isLoading: false, lastUpdated: new Date() });
        } catch (error: any) {
          set({ isLoading: false, error: error.message });
        }
      },
      addUnit: async (unitData) => { /* Similar to addCategory */ 
        try {
          const response = await fetch('/api/settings/units', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(unitData),
          });
          if (!response.ok) { const errData = await response.json(); throw new Error(errData.message || 'Failed to add unit');}
          const newUnit = await response.json();
          const processed = processApiUnit(newUnit);
          set(state => ({ units: [...state.units, processed].sort((a,b) => a.name.localeCompare(b.name)), lastUpdated: new Date() }));
          return processed;
        } catch (error: any) { console.error(error); return null; }
      },
      updateUnit: async (unitId, unitData) => { /* Similar to updateCategory */
        try {
          const response = await fetch(`/api/settings/units/${unitId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(unitData),
          });
          if (!response.ok) { const errData = await response.json(); throw new Error(errData.message || 'Failed to update unit');}
          const updatedUnit = await response.json();
          const processed = processApiUnit(updatedUnit);
          set(state => ({ units: state.units.map(u => u.id === unitId ? processed : u).sort((a,b) => a.name.localeCompare(b.name)), lastUpdated: new Date() }));
          return true;
        } catch (error: any) { console.error(error); return false; }
      },
      deleteUnit: async (unitId) => { /* Similar to deleteCategory */ 
        try {
          const response = await fetch(`/api/settings/units/${unitId}`, { method: 'DELETE' });
          if (!response.ok) { const errData = await response.json(); throw new Error(errData.message || 'Failed to delete unit');}
          set(state => ({ units: state.units.filter(u => u.id !== unitId), lastUpdated: new Date() }));
          return true;
        } catch (error: any) { console.error(error); return false; }
      },
      getUnitById: (unitId: string) => get().units.find(u => u.id === unitId),

      fetchSuppliers: async () => { /* Similar to fetchCategories */ 
        set({ isLoading: true, error: null });
        try {
          const response = await fetch('/api/settings/suppliers');
          if (!response.ok) throw new Error('Failed to fetch suppliers');
          const data = await response.json();
          set({ suppliers: data.map(processApiSupplier).sort((a:Supplier,b:Supplier) => a.name.localeCompare(b.name)), isLoading: false, lastUpdated: new Date() });
        } catch (error: any) {
          set({ isLoading: false, error: error.message });
        }
      },
      addSupplier: async (supplierData) => { /* Similar to addCategory */ 
         try {
          const response = await fetch('/api/settings/suppliers', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(supplierData),
          });
          if (!response.ok) { const errData = await response.json(); throw new Error(errData.message || 'Failed to add supplier');}
          const newSupplier = await response.json();
          const processed = processApiSupplier(newSupplier);
          set(state => ({ suppliers: [...state.suppliers, processed].sort((a,b) => a.name.localeCompare(b.name)), lastUpdated: new Date() }));
          return processed;
        } catch (error: any) { console.error(error); return null; }
      },
      updateSupplier: async (supplierId, supplierData) => { /* Similar to updateCategory */ 
        try {
          const response = await fetch(`/api/settings/suppliers/${supplierId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(supplierData),
          });
          if (!response.ok) { const errData = await response.json(); throw new Error(errData.message || 'Failed to update supplier');}
          const updatedSupplier = await response.json();
          const processed = processApiSupplier(updatedSupplier);
          set(state => ({ suppliers: state.suppliers.map(s => s.id === supplierId ? processed : s).sort((a,b) => a.name.localeCompare(b.name)), lastUpdated: new Date() }));
          return true;
        } catch (error: any) { console.error(error); return false; }
      },
      deleteSupplier: async (supplierId) => { /* Similar to deleteCategory */ 
        try {
          const response = await fetch(`/api/settings/suppliers/${supplierId}`, { method: 'DELETE' });
          if (!response.ok) { const errData = await response.json(); throw new Error(errData.message || 'Failed to delete supplier');}
          set(state => ({ suppliers: state.suppliers.filter(s => s.id !== supplierId), lastUpdated: new Date() }));
          return true;
        } catch (error: any) { console.error(error); return false; }
      },
      getSupplierById: (supplierId: string) => get().suppliers.find(s => s.id === supplierId),
      
      // Staff Methods (to be implemented with API calls)
      fetchStaffMembers: async () => { /* API call */ set({ isLoading: false }); },
      addStaffMember: async (staffData) => { /* API call */ return null; },
      updateStaffMember: async (staffId, staffData) => { /* API call */ return false; },
      deleteStaffMember: async (staffId) => { /* API call */ return false; },
      deleteMultipleStaffMembers: async (staffIds) => { /* API call */ return false; },
      getStaffMemberById: (staffId: string) => get().staffMembers.find(s => s.id === staffId),

      // Grade Methods (to be implemented with API calls)
      fetchGrades: async () => { /* API call */ set({ isLoading: false }); },
      addGrade: async (gradeData) => { /* API call */ return null; },
      updateGrade: async (gradeId, gradeData) => { /* API call */ return false; },
      deleteGrade: async (gradeId) => { /* API call */ return false; },
      deleteMultipleGrades: async (gradeIds) => { /* API call */ return false; },
      getGradeById: (gradeId: string) => get().grades.find(g => g.id === gradeId),
        
      setSettings: (settings) => set(state => ({ 
        ...state, 
        ...settings, 
        lastUpdated: new Date() 
      })),
    })
);

if (typeof window !== 'undefined') {
  useSettingsStore.getState().fetchCategories();
  useSettingsStore.getState().fetchUnits();
  useSettingsStore.getState().fetchSuppliers();
  // useSettingsStore.getState().fetchStaffMembers(); // TODO: Implement
  // useSettingsStore.getState().fetchGrades(); // TODO: Implement
}

    