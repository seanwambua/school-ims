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

  // Add other dialog states here as needed
  // e.g., Requisition, PO, Issuance dialogs
}

export const useUIDialogStore = create<UIDialogState>((set) => ({
  // Item Dialogs
  isAddItemDialogOpen: false,
  isEditItemDialogOpen: false,
  editingItemId: null,
  openAddItemDialog: () => set({ isAddItemDialogOpen: true }),
  closeAddItemDialog: () => set({ isAddItemDialogOpen: false, editingItemId: null }), // Reset editingId on close
  openEditItemDialog: (itemId) => set({ isEditItemDialogOpen: true, editingItemId: itemId }),
  closeEditItemDialog: () => set({ isEditItemDialogOpen: false, editingItemId: null }),

  // Location Dialogs
  isAddLocationDialogOpen: false,
  isEditLocationDialogOpen: false,
  editingLocationId: null,
  openAddLocationDialog: () => set({ isAddLocationDialogOpen: true }),
  closeAddLocationDialog: () => set({ isAddLocationDialogOpen: false, editingLocationId: null }),
  openEditLocationDialog: (locationId) => set({ isEditLocationDialogOpen: true, editingLocationId: locationId }),
  closeEditLocationDialog: () => set({ isEditLocationDialogOpen: false, editingLocationId: null }),
}));
