
import { create } from 'zustand';
import type { StaffMember, Grade, Category, Unit, Supplier } from '@prisma/client';
import type { StaffFormValues, GradeFormValues, SimpleNameFormValues } from '@/lib/schemas';
import { getDisplayValue } from '../utils'; 
import prisma from '@/lib/prisma'; // Assuming prisma client is setup here for API calls

// Process functions for API data
const processApiCategory = (cat: any): Category => ({ 
  ...cat, 
  name: getDisplayValue(cat.name),
  createdAt: cat.createdAt ? new Date(cat.createdAt) : new Date(), 
  updatedAt: cat.updatedAt ? new Date(cat.updatedAt) : new Date() 
});
const processApiUnit = (unit: any): Unit => ({ 
  ...unit, 
  name: getDisplayValue(unit.name),
  createdAt: unit.createdAt ? new Date(unit.createdAt) : new Date(), 
  updatedAt: unit.updatedAt ? new Date(unit.updatedAt) : new Date() 
});
const processApiSupplier = (sup: any): Supplier => ({ 
  ...sup, 
  name: getDisplayValue(sup.name),
  createdAt: sup.createdAt ? new Date(sup.createdAt) : new Date(), 
  updatedAt: sup.updatedAt ? new Date(sup.updatedAt) : new Date() 
});
const processApiStaff = (staff: any): StaffMember => ({ 
  ...staff, 
  name: getDisplayValue(staff.name),
  role: getDisplayValue(staff.role),
  department: staff.department ? getDisplayValue(staff.department) : null,
  email: staff.email ? getDisplayValue(staff.email) : null,
  phone: staff.phone ? getDisplayValue(staff.phone) : null,
  createdAt: staff.createdAt ? new Date(staff.createdAt) : new Date(), 
  updatedAt: staff.updatedAt ? new Date(staff.updatedAt) : new Date() 
});
const processApiGrade = (grade: any): Grade => ({ 
  ...grade, 
  name: getDisplayValue(grade.name),
  teacherInCharge: grade.teacherInCharge ? getDisplayValue(grade.teacherInCharge) : null,
  studentEnrollment: grade.studentEnrollment === null ? null : Number(grade.studentEnrollment || 0), // Ensure number or null
  createdAt: grade.createdAt ? new Date(grade.createdAt) : new Date(), 
  updatedAt: grade.updatedAt ? new Date(grade.updatedAt) : new Date() 
});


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
          set(state => ({ categories: [...state.categories, processed].sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), isLoading: false, lastUpdated: new Date() }));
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
          set(state => ({ categories: state.categories.map(c => c.id === categoryId ? processed : c).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), isLoading: false, lastUpdated: new Date() }));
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
          set(state => ({ categories: state.categories.filter(c => c.id !== categoryId), isLoading: false, lastUpdated: new Date() }));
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
          set({ units: data.map(processApiUnit).sort((a:Unit,b:Unit) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), isLoading: false, lastUpdated: new Date() });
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
          set(state => ({ units: [...state.units, processed].sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), isLoading: false, lastUpdated: new Date() }));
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
          set(state => ({ units: state.units.map(u => u.id === unitId ? processed : u).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), isLoading: false, lastUpdated: new Date() }));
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
          set(state => ({ units: state.units.filter(u => u.id !== unitId), isLoading: false, lastUpdated: new Date() }));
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
          set({ suppliers: data.map(processApiSupplier).sort((a:Supplier,b:Supplier) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), isLoading: false, lastUpdated: new Date() });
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
          set(state => ({ suppliers: [...state.suppliers, processed].sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), isLoading: false, lastUpdated: new Date() }));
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
          set(state => ({ suppliers: state.suppliers.map(s => s.id === supplierId ? processed : s).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), isLoading: false, lastUpdated: new Date() }));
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
          set(state => ({ suppliers: state.suppliers.filter(s => s.id !== supplierId), isLoading: false, lastUpdated: new Date() }));
          return true;
        } catch (error: any) { 
            console.error("Error deleting supplier:", error); 
            set({isLoading: false, error: error.message, lastUpdated: new Date()});
            return false; 
        }
      },
      getSupplierById: (supplierId: string) => get().suppliers.find(s => s.id === supplierId),
      
      fetchStaffMembers: async () => { set({ isLoading: false }); }, // Placeholder
      addStaffMember: async (staffData) => { return null; }, // Placeholder
      updateStaffMember: async (staffId, staffData) => { return false; }, // Placeholder
      deleteStaffMember: async (staffId) => { return false; }, // Placeholder
      deleteMultipleStaffMembers: async (staffIds) => { return false; }, // Placeholder
      getStaffMemberById: (staffId: string) => get().staffMembers.find(s => s.id === staffId),

      fetchGrades: async () => { set({ isLoading: false }); }, // Placeholder
      addGrade: async (gradeData) => { 
        set({ isLoading: true, error: null });
        try {
          // Simulate API call for adding a grade
          await new Promise(resolve => setTimeout(resolve, 500)); // Mock delay
          const newGrade: Grade = {
            id: `grade-${Date.now()}`,
            name: gradeData.name,
            teacherInCharge: gradeData.teacherInCharge || null,
            studentEnrollment: gradeData.studentEnrollment || null,
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          set(state => ({ 
            grades: [...state.grades, newGrade].sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name))), 
            isLoading: false, 
            lastUpdated: new Date() 
          }));
          return newGrade;
        } catch (error: any) {
          console.error("Error adding grade:", error);
          set({ isLoading: false, error: error.message, lastUpdated: new Date() });
          return null;
        }
      },
      updateGrade: async (gradeId, gradeData) => { 
        set({ isLoading: true, error: null });
        try {
          // Simulate API call for updating a grade
          await new Promise(resolve => setTimeout(resolve, 500)); // Mock delay
          let updatedGrade: Grade | undefined = undefined;
          set(state => {
            const newGrades = state.grades.map(g => {
              if (g.id === gradeId) {
                updatedGrade = { 
                  ...g, 
                  ...gradeData,
                  name: gradeData.name || g.name, // Ensure name is present
                  studentEnrollment: gradeData.studentEnrollment === undefined ? g.studentEnrollment : gradeData.studentEnrollment,
                  updatedAt: new Date() 
                };
                return updatedGrade;
              }
              return g;
            }).sort((a,b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name)));
            return { grades: newGrades, isLoading: false, lastUpdated: new Date() };
          });
          return !!updatedGrade;
        } catch (error: any) {
           console.error("Error updating grade:", error);
           set({ isLoading: false, error: error.message, lastUpdated: new Date() });
           return false;
        }
      },
      deleteGrade: async (gradeId) => { return false; }, // Placeholder
      deleteMultipleGrades: async (gradeIds) => { return false; }, // Placeholder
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
  // TODO: Implement and call fetchStaffMembers and fetchGrades if they fetch from API
}
