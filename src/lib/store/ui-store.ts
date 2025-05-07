
import { create } from 'zustand';

type DialogMode = 'add' | 'edit';

interface UIState {
  // Inventory Page Dialogs
  isAddItemDialogOpen: boolean;
  openAddItemDialog: () => void;
  closeAddItemDialog: () => void;

  isEditItemDialogOpen: boolean;
  editingItemId: string | null;
  openEditItemDialog: (itemId: string) => void;
  closeEditItemDialog: () => void;

  isAddLocationDialogOpen: boolean;
  openAddLocationDialog: () => void;
  closeAddLocationDialog: () => void;

  isEditLocationDialogOpen: boolean;
  editingLocationId: string | null;
  openEditLocationDialog: (locationId: string) => void;
  closeEditLocationDialog: () => void;

  isDeleteLocationAlertDialogOpen: boolean;
  locationToDeleteId: string | null;
  openDeleteLocationAlertDialog: (locationId: string) => void;
  closeDeleteLocationAlertDialog: () => void;

  isDeleteItemAlertDialogOpen: boolean;
  itemToDeleteId: string | null;
  openDeleteItemAlertDialog: (itemId: string) => void;
  closeDeleteItemAlertDialog: () => void;

  // Requisitions Page Dialogs
  isDeleteRequisitionAlertDialogOpen: boolean;
  requisitionToDeleteId: string | null;
  openDeleteRequisitionAlertDialog: (requisitionId: string) => void;
  closeDeleteRequisitionAlertDialog: () => void;

  // Purchase Orders Page Dialogs
  isDeletePurchaseOrderAlertDialogOpen: boolean;
  purchaseOrderToDeleteId: string | null;
  openDeletePurchaseOrderAlertDialog: (poId: string) => void;
  closeDeletePurchaseOrderAlertDialog: () => void;

  // Settings - Staff Page Dialogs
  isStaffFormDialogOpen: boolean;
  editingStaffId: string | null;
  staffFormDialogMode: DialogMode;
  openStaffFormDialog: (mode: DialogMode, staffId?: string) => void;
  closeStaffFormDialog: () => void;

  isDeleteStaffAlertDialogOpen: boolean;
  staffToDeleteId: string | null;
  openDeleteStaffAlertDialog: (staffId: string) => void;
  closeDeleteStaffAlertDialog: () => void;

  // Settings - Grades Page Dialogs
  isGradeFormDialogOpen: boolean;
  editingGradeId: string | null;
  gradeFormDialogMode: DialogMode;
  openGradeFormDialog: (mode: DialogMode, gradeId?: string) => void;
  closeGradeFormDialog: () => void;

  isDeleteGradeAlertDialogOpen: boolean;
  gradeToDeleteId: string | null;
  openDeleteGradeAlertDialog: (gradeId: string) => void;
  closeDeleteGradeAlertDialog: () => void;
  
  // Settings - General (Categories, Units, Suppliers) Dialogs
  isCategoryFormDialogOpen: boolean;
  editingCategoryName: string | null;
  originalCategoryNameForEdit: string | null;
  categoryFormDialogMode: DialogMode;
  openCategoryFormDialog: (mode: DialogMode, categoryName?: string) => void;
  closeCategoryFormDialog: () => void;

  isDeleteCategoryAlertDialogOpen: boolean;
  categoryToDeleteName: string | null;
  openDeleteCategoryAlertDialog: (categoryName: string) => void;
  closeDeleteCategoryAlertDialog: () => void;

  isUnitFormDialogOpen: boolean;
  editingUnitName: string | null;
  originalUnitNameForEdit: string | null;
  unitFormDialogMode: DialogMode;
  openUnitFormDialog: (mode: DialogMode, unitName?: string) => void;
  closeUnitFormDialog: () => void;

  isDeleteUnitAlertDialogOpen: boolean;
  unitToDeleteName: string | null;
  openDeleteUnitAlertDialog: (unitName: string) => void;
  closeDeleteUnitAlertDialog: () => void;

  isSupplierFormDialogOpen: boolean;
  editingSupplierName: string | null;
  originalSupplierNameForEdit: string | null;
  supplierFormDialogMode: DialogMode;
  openSupplierFormDialog: (mode: DialogMode, supplierName?: string) => void;
  closeSupplierFormDialog: () => void;

  isDeleteSupplierAlertDialogOpen: boolean;
  supplierToDeleteName: string | null;
  openDeleteSupplierAlertDialog: (supplierName: string) => void;
  closeDeleteSupplierAlertDialog: () => void;

}

export const useUIStore = create<UIState>((set) => ({
  // Inventory
  isAddItemDialogOpen: false,
  openAddItemDialog: () => set({ isAddItemDialogOpen: true }),
  closeAddItemDialog: () => set({ isAddItemDialogOpen: false }),

  isEditItemDialogOpen: false,
  editingItemId: null,
  openEditItemDialog: (itemId) => set({ isEditItemDialogOpen: true, editingItemId: itemId }),
  closeEditItemDialog: () => set({ isEditItemDialogOpen: false, editingItemId: null }),

  isAddLocationDialogOpen: false,
  openAddLocationDialog: () => set({ isAddLocationDialogOpen: true }),
  closeAddLocationDialog: () => set({ isAddLocationDialogOpen: false }),

  isEditLocationDialogOpen: false,
  editingLocationId: null,
  openEditLocationDialog: (locationId) => set({ isEditLocationDialogOpen: true, editingLocationId: locationId }),
  closeEditLocationDialog: () => set({ isEditLocationDialogOpen: false, editingLocationId: null }),

  isDeleteLocationAlertDialogOpen: false,
  locationToDeleteId: null,
  openDeleteLocationAlertDialog: (locationId) => set({ isDeleteLocationAlertDialogOpen: true, locationToDeleteId: locationId }),
  closeDeleteLocationAlertDialog: () => set({ isDeleteLocationAlertDialogOpen: false, locationToDeleteId: null }),

  isDeleteItemAlertDialogOpen: false,
  itemToDeleteId: null,
  openDeleteItemAlertDialog: (itemId) => set({ isDeleteItemAlertDialogOpen: true, itemToDeleteId: itemId }),
  closeDeleteItemAlertDialog: () => set({ isDeleteItemAlertDialogOpen: false, itemToDeleteId: null }),

  // Requisitions
  isDeleteRequisitionAlertDialogOpen: false,
  requisitionToDeleteId: null,
  openDeleteRequisitionAlertDialog: (requisitionId) => set({ isDeleteRequisitionAlertDialogOpen: true, requisitionToDeleteId: requisitionId }),
  closeDeleteRequisitionAlertDialog: () => set({ isDeleteRequisitionAlertDialogOpen: false, requisitionToDeleteId: null }),

  // Purchase Orders
  isDeletePurchaseOrderAlertDialogOpen: false,
  purchaseOrderToDeleteId: null,
  openDeletePurchaseOrderAlertDialog: (poId) => set({ isDeletePurchaseOrderAlertDialogOpen: true, purchaseOrderToDeleteId: poId }),
  closeDeletePurchaseOrderAlertDialog: () => set({ isDeletePurchaseOrderAlertDialogOpen: false, purchaseOrderToDeleteId: null }),

  // Settings - Staff
  isStaffFormDialogOpen: false,
  editingStaffId: null,
  staffFormDialogMode: 'add',
  openStaffFormDialog: (mode, staffId) => set({ isStaffFormDialogOpen: true, staffFormDialogMode: mode, editingStaffId: staffId || null }),
  closeStaffFormDialog: () => set({ isStaffFormDialogOpen: false, editingStaffId: null }),
  
  isDeleteStaffAlertDialogOpen: false,
  staffToDeleteId: null,
  openDeleteStaffAlertDialog: (staffId) => set({ isDeleteStaffAlertDialogOpen: true, staffToDeleteId: staffId }),
  closeDeleteStaffAlertDialog: () => set({ isDeleteStaffAlertDialogOpen: false, staffToDeleteId: null }),

  // Settings - Grades
  isGradeFormDialogOpen: false,
  editingGradeId: null,
  gradeFormDialogMode: 'add',
  openGradeFormDialog: (mode, gradeId) => set({ isGradeFormDialogOpen: true, gradeFormDialogMode: mode, editingGradeId: gradeId || null }),
  closeGradeFormDialog: () => set({ isGradeFormDialogOpen: false, editingGradeId: null }),

  isDeleteGradeAlertDialogOpen: false,
  gradeToDeleteId: null,
  openDeleteGradeAlertDialog: (gradeId) => set({ isDeleteGradeAlertDialogOpen: true, gradeToDeleteId: gradeId }),
  closeDeleteGradeAlertDialog: () => set({ isDeleteGradeAlertDialogOpen: false, gradeToDeleteId: null }),

  // Settings - General
  isCategoryFormDialogOpen: false,
  editingCategoryName: null,
  originalCategoryNameForEdit: null,
  categoryFormDialogMode: 'add',
  openCategoryFormDialog: (mode, categoryName) => set({ 
    isCategoryFormDialogOpen: true, 
    categoryFormDialogMode: mode, 
    editingCategoryName: categoryName || null,
    originalCategoryNameForEdit: mode === 'edit' ? categoryName : null,
  }),
  closeCategoryFormDialog: () => set({ isCategoryFormDialogOpen: false, editingCategoryName: null, originalCategoryNameForEdit: null }),

  isDeleteCategoryAlertDialogOpen: false,
  categoryToDeleteName: null,
  openDeleteCategoryAlertDialog: (categoryName) => set({ isDeleteCategoryAlertDialogOpen: true, categoryToDeleteName: categoryName }),
  closeDeleteCategoryAlertDialog: () => set({ isDeleteCategoryAlertDialogOpen: false, categoryToDeleteName: null }),

  isUnitFormDialogOpen: false,
  editingUnitName: null,
  originalUnitNameForEdit: null,
  unitFormDialogMode: 'add',
  openUnitFormDialog: (mode, unitName) => set({ 
    isUnitFormDialogOpen: true, 
    unitFormDialogMode: mode, 
    editingUnitName: unitName || null,
    originalUnitNameForEdit: mode === 'edit' ? unitName : null,
  }),
  closeUnitFormDialog: () => set({ isUnitFormDialogOpen: false, editingUnitName: null, originalUnitNameForEdit: null }),
  
  isDeleteUnitAlertDialogOpen: false,
  unitToDeleteName: null,
  openDeleteUnitAlertDialog: (unitName) => set({ isDeleteUnitAlertDialogOpen: true, unitToDeleteName: unitName }),
  closeDeleteUnitAlertDialog: () => set({ isDeleteUnitAlertDialogOpen: false, unitToDeleteName: null }),

  isSupplierFormDialogOpen: false,
  editingSupplierName: null,
  originalSupplierNameForEdit: null,
  supplierFormDialogMode: 'add',
  openSupplierFormDialog: (mode, supplierName) => set({ 
    isSupplierFormDialogOpen: true, 
    supplierFormDialogMode: mode, 
    editingSupplierName: supplierName || null,
    originalSupplierNameForEdit: mode === 'edit' ? supplierName : null,
  }),
  closeSupplierFormDialog: () => set({ isSupplierFormDialogOpen: false, editingSupplierName: null, originalSupplierNameForEdit: null }),

  isDeleteSupplierAlertDialogOpen: false,
  supplierToDeleteName: null,
  openDeleteSupplierAlertDialog: (supplierName) => set({ isDeleteSupplierAlertDialogOpen: true, supplierToDeleteName: supplierName }),
  closeDeleteSupplierAlertDialog: () => set({ isDeleteSupplierAlertDialogOpen: false, supplierToDeleteName: null }),
}));
