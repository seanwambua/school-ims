
import { create } from 'zustand';

interface UIDialogState {
  // Item Dialogs
  isAddItemDialogOpen: boolean;
  isEditItemDialogOpen: boolean;
  editingItemId: string | null;
  isBatchEditItemDialogOpen: boolean; 
  openAddItemDialog: () => void;
  closeAddItemDialog: () => void;
  openEditItemDialog: (itemId: string) => void;
  closeEditItemDialog: () => void;
  openBatchEditItemDialog: () => void; 
  closeBatchEditItemDialog: () => void; 

  // Location Dialogs
  isAddLocationDialogOpen: boolean;
  isEditLocationDialogOpen: boolean;
  editingLocationId: string | null;
  openAddLocationDialog: () => void;
  closeAddLocationDialog: () => void;
  openEditLocationDialog: (locationId: string) => void;
  closeEditLocationDialog: () => void;

  // Grade Dialogs
  isAddGradeDialogOpen: boolean;
  isEditGradeDialogOpen: boolean;
  editingGradeId: string | null;
  openAddGradeDialog: () => void;
  closeAddGradeDialog: () => void;
  openEditGradeDialog: (gradeId: string) => void;
  closeEditGradeDialog: () => void;

  // Requisition Dialogs
  isAddRequisitionDialogOpen: boolean;
  openAddRequisitionDialog: () => void;
  closeAddRequisitionDialog: () => void;
  isEditRequisitionDialogOpen: boolean;
  editingRequisitionId: string | null;
  openEditRequisitionDialog: (requisitionId: string) => void;
  closeEditRequisitionDialog: () => void;
  isRequisitionImportDialogOpen: boolean; 
  openRequisitionImportDialog: () => void; 
  closeRequisitionImportDialog: () => void; 


  // Purchase Order Dialogs
  isAddPurchaseOrderDialogOpen: boolean;
  openAddPurchaseOrderDialog: () => void;
  closeAddPurchaseOrderDialog: () => void;
  isEditPurchaseOrderDialogOpen: boolean;
  editingPurchaseOrderId: string | null;
  openEditPurchaseOrderDialog: (poId: string) => void;
  closeEditPurchaseOrderDialog: () => void;
  
  isViewPurchaseOrderDialogOpen: boolean;
  viewingPurchaseOrderId: string | null;
  openViewPurchaseOrderDialog: (poId: string) => void;
  closeViewPurchaseOrderDialog: () => void;


  // Fulfillment Dialog
  isAddFulfillmentDialogOpen: boolean;
  openAddFulfillmentDialog: (requisitionId?: string) => void;
  closeAddFulfillmentDialog: () => void;
  fulfillingRequisitionId: string | null; 

  // Inventory Import Dialog
  isInventoryImportDialogOpen: boolean;
  openInventoryImportDialog: () => void;
  closeInventoryImportDialog: () => void;
  isInventoryImportProcessing: boolean; // New state for inventory import
  setIsInventoryImportProcessing: (isLoading: boolean) => void; // New action

  // Fulfillment Import Dialog
  isFulfillmentImportDialogOpen: boolean;
  openFulfillmentImportDialog: () => void;
  closeFulfillmentImportDialog: () => void;

}

export const useUIDialogStore = create<UIDialogState>((set) => ({
  // Item Dialogs
  isAddItemDialogOpen: false,
  isEditItemDialogOpen: false,
  editingItemId: null,
  isBatchEditItemDialogOpen: false,
  openAddItemDialog: () => set({ isAddItemDialogOpen: true, editingItemId: null }), 
  closeAddItemDialog: () => set({ isAddItemDialogOpen: false, editingItemId: null }),
  openEditItemDialog: (itemId) => set({ isEditItemDialogOpen: true, editingItemId: itemId }),
  closeEditItemDialog: () => set({ isEditItemDialogOpen: false, editingItemId: null }),
  openBatchEditItemDialog: () => set({ isBatchEditItemDialogOpen: true }),
  closeBatchEditItemDialog: () => set({ isBatchEditItemDialogOpen: false }),

  // Location Dialogs
  isAddLocationDialogOpen: false,
  isEditLocationDialogOpen: false,
  editingLocationId: null,
  openAddLocationDialog: () => set({ isAddLocationDialogOpen: true, editingLocationId: null }), 
  closeAddLocationDialog: () => set({ isAddLocationDialogOpen: false, editingLocationId: null }),
  openEditLocationDialog: (locationId) => set({ isEditLocationDialogOpen: true, editingLocationId: locationId }),
  closeEditLocationDialog: () => set({ isEditLocationDialogOpen: false, editingLocationId: null }),

  // Grade Dialogs
  isAddGradeDialogOpen: false,
  isEditGradeDialogOpen: false,
  editingGradeId: null,
  openAddGradeDialog: () => set({ isAddGradeDialogOpen: true, editingGradeId: null }),
  closeAddGradeDialog: () => set({ isAddGradeDialogOpen: false, editingGradeId: null }),
  openEditGradeDialog: (gradeId) => set({ isEditGradeDialogOpen: true, editingGradeId: gradeId }),
  closeEditGradeDialog: () => set({ isEditGradeDialogOpen: false, editingGradeId: null }),

  // Requisition Dialogs
  isAddRequisitionDialogOpen: false,
  openAddRequisitionDialog: () => set({ isAddRequisitionDialogOpen: true, editingRequisitionId: null }),
  closeAddRequisitionDialog: () => set({ isAddRequisitionDialogOpen: false, editingRequisitionId: null }),
  isEditRequisitionDialogOpen: false,
  editingRequisitionId: null,
  openEditRequisitionDialog: (requisitionId) => set({ isEditRequisitionDialogOpen: true, editingRequisitionId: requisitionId }),
  closeEditRequisitionDialog: () => set({ isEditRequisitionDialogOpen: false, editingRequisitionId: null }),
  isRequisitionImportDialogOpen: false, 
  openRequisitionImportDialog: () => set({ isRequisitionImportDialogOpen: true }), 
  closeRequisitionImportDialog: () => set({ isRequisitionImportDialogOpen: false }), 


  // Purchase Order Dialogs
  isAddPurchaseOrderDialogOpen: false,
  openAddPurchaseOrderDialog: () => set({ isAddPurchaseOrderDialogOpen: true, editingPurchaseOrderId: null }),
  closeAddPurchaseOrderDialog: () => set({ isAddPurchaseOrderDialogOpen: false, editingPurchaseOrderId: null }),
  isEditPurchaseOrderDialogOpen: false,
  editingPurchaseOrderId: null,
  openEditPurchaseOrderDialog: (poId) => set({ isEditPurchaseOrderDialogOpen: true, editingPurchaseOrderId: poId }),
  closeEditPurchaseOrderDialog: () => set({ isEditPurchaseOrderDialogOpen: false, editingPurchaseOrderId: null }),

  isViewPurchaseOrderDialogOpen: false,
  viewingPurchaseOrderId: null,
  openViewPurchaseOrderDialog: (poId) => set({ isViewPurchaseOrderDialogOpen: true, viewingPurchaseOrderId: poId}),
  closeViewPurchaseOrderDialog: () => set({ isViewPurchaseOrderDialogOpen: false, viewingPurchaseOrderId: null}),

  // Fulfillment Dialog
  isAddFulfillmentDialogOpen: false,
  fulfillingRequisitionId: null,
  openAddFulfillmentDialog: (requisitionId) => set( state => ({ 
    isAddFulfillmentDialogOpen: true, 
    fulfillingRequisitionId: requisitionId || null 
  })),
  closeAddFulfillmentDialog: () => set( state => ({ 
    isAddFulfillmentDialogOpen: false, 
    fulfillingRequisitionId: null 
  })),

  // Inventory Import Dialog
  isInventoryImportDialogOpen: false,
  openInventoryImportDialog: () => set({ isInventoryImportDialogOpen: true }),
  closeInventoryImportDialog: () => set({ isInventoryImportDialogOpen: false }),
  isInventoryImportProcessing: false, // Initial state
  setIsInventoryImportProcessing: (isLoading) => set({ isInventoryImportProcessing: isLoading }), // Action

  // Fulfillment Import Dialog
  isFulfillmentImportDialogOpen: false,
  openFulfillmentImportDialog: () => set({ isFulfillmentImportDialogOpen: true }),
  closeFulfillmentImportDialog: () => set({ isFulfillmentImportDialogOpen: false }),
}));
