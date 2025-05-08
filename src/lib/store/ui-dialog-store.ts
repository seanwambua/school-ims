import { create } from 'zustand';

interface UIDialogState {
  // Item Dialogs
  isAddItemDialogOpen: boolean;
  isEditItemDialogOpen: boolean;
  editingItemId: string | null;
  openAddItemDialog: () => void;
  closeAddItemDialog: () => void;
  openEditItemDialog: (itemId: string) => void;
  closeEditItemDialog: () => void;

  // Location Dialogs
  isAddLocationDialogOpen: boolean;
  isEditLocationDialogOpen: boolean;
  editingLocationId: string | null;
  openAddLocationDialog: () => void;
  closeAddLocationDialog: () => void;
  openEditLocationDialog: (locationId: string) => void;
  closeEditLocationDialog: () => void;

  // Requisition Dialogs
  isAddRequisitionDialogOpen: boolean;
  openAddRequisitionDialog: () => void;
  closeAddRequisitionDialog: () => void;
  isEditRequisitionDialogOpen: boolean;
  editingRequisitionId: string | null;
  openEditRequisitionDialog: (requisitionId: string) => void;
  closeEditRequisitionDialog: () => void;

  // Purchase Order Dialogs (Placeholders for future, matching pattern)
  isAddPurchaseOrderDialogOpen: boolean;
  openAddPurchaseOrderDialog: () => void;
  closeAddPurchaseOrderDialog: () => void;
  isEditPurchaseOrderDialogOpen: boolean;
  editingPurchaseOrderId: string | null;
  openEditPurchaseOrderDialog: (poId: string) => void;
  closeEditPurchaseOrderDialog: () => void;
  
  // View Purchase Order Dialog
  isViewPurchaseOrderDialogOpen: boolean;
  viewingPurchaseOrderId: string | null;
  openViewPurchaseOrderDialog: (poId: string) => void;
  closeViewPurchaseOrderDialog: () => void;


  // Issuance Dialog (Placeholder for future)
  isAddIssuanceDialogOpen: boolean;
  openAddIssuanceDialog: (requisitionId?: string) => void; // Can optionally take a requisition ID
  closeAddIssuanceDialog: () => void;
  fulfillingRequisitionId: string | null; // To pass requisition ID to issuance dialog

}

export const useUIDialogStore = create<UIDialogState>((set) => ({
  // Item Dialogs
  isAddItemDialogOpen: false,
  isEditItemDialogOpen: false,
  editingItemId: null,
  openAddItemDialog: () => set({ isAddItemDialogOpen: true, editingItemId: null }), // Ensure editingItemId is null for add
  closeAddItemDialog: () => set({ isAddItemDialogOpen: false, editingItemId: null }),
  openEditItemDialog: (itemId) => set({ isEditItemDialogOpen: true, editingItemId: itemId }),
  closeEditItemDialog: () => set({ isEditItemDialogOpen: false, editingItemId: null }),

  // Location Dialogs
  isAddLocationDialogOpen: false,
  isEditLocationDialogOpen: false,
  editingLocationId: null,
  openAddLocationDialog: () => set({ isAddLocationDialogOpen: true, editingLocationId: null }), // Ensure editingLocationId is null for add
  closeAddLocationDialog: () => set({ isAddLocationDialogOpen: false, editingLocationId: null }),
  openEditLocationDialog: (locationId) => set({ isEditLocationDialogOpen: true, editingLocationId: locationId }),
  closeEditLocationDialog: () => set({ isEditLocationDialogOpen: false, editingLocationId: null }),

  // Requisition Dialogs
  isAddRequisitionDialogOpen: false,
  openAddRequisitionDialog: () => set({ isAddRequisitionDialogOpen: true, editingRequisitionId: null }),
  closeAddRequisitionDialog: () => set({ isAddRequisitionDialogOpen: false, editingRequisitionId: null }),
  isEditRequisitionDialogOpen: false,
  editingRequisitionId: null,
  openEditRequisitionDialog: (requisitionId) => set({ isEditRequisitionDialogOpen: true, editingRequisitionId: requisitionId }),
  closeEditRequisitionDialog: () => set({ isEditRequisitionDialogOpen: false, editingRequisitionId: null }),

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

  // Issuance Dialog
  isAddIssuanceDialogOpen: false,
  fulfillingRequisitionId: null,
  openAddIssuanceDialog: (requisitionId) => set({ isAddIssuanceDialogOpen: true, fulfillingRequisitionId: requisitionId || null }),
  closeAddIssuanceDialog: () => set({ isAddIssuanceDialogOpen: false, fulfillingRequisitionId: null }),

}));
