
'use client';

import * as React from 'react';
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PlusCircle, Trash2, ChevronLeft, ChevronRight, Save, Upload, FileDown, Edit, Search, MoreHorizontal, FileEdit } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger,
    DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import {
  RHFFormProvider,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import InventoryItemsTable from '@/components/inventory-items-table';
import { ItemForm } from '@/components/item-form';
import { itemFormSchema, type ItemFormValues, locationFormSchema, type LocationFormValues, itemBatchEditFormSchema, type ItemBatchEditFormValues } from '@/lib/schemas';
import { useInventoryStore, useSettingsStore, useUIDialogStore } from '@/lib/store';
import { useToast } from "@/hooks/use-toast";
import type { Item, StorageLocation, Category, Unit, Supplier } from "@/lib/types"; // Assuming these types are correctly defined
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from "@/components/ui/checkbox";
import { InventoryImportDialog } from '@/components/inventory-import-dialog';
import { InventoryBatchEditDialog } from '@/components/inventory-batch-edit-dialog';
import { exportDataToCSV, downloadTextFile, safeFormatDate, getDisplayValue, cn } from '@/lib/utils';
import { motion as fm } from "framer-motion";

const ITEMS_PER_PAGE = 10;
const defaultItemFormValues: ItemFormValues = {
    name: "", description: "", quantity: 0,
    reorderPoint: 0,
    categoryId: "", // Ensure this aligns with how you handle IDs vs names
    unitId: "",     // Ensure this aligns
    locationId: null, // Changed to null for optional Prisma relation
    supplierId: null, // Changed to null for optional Prisma relation
    // removed 'location' and 'categoryName' etc. as the form should deal with IDs
};

const pageVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: "easeOut",
    },
  },
};

interface BatchItemUpdatesType {
  categoryId?: string;
  unitId?: string;
  locationId?: string | null;
  supplierId?: string | null;
  reorderPoint?: number;
}

const ErrorBoundaryWrapper = ({ children }: { children: React.ReactNode }) => {
  // This is a simplified error boundary for demonstration.
  // In a real app, you'd likely use a class component with componentDidCatch
  // or a library that provides more robust error boundary functionality.
  const [hasError, setHasError] = React.useState(false);

  // This effect is a placeholder. Proper error boundaries are class components.
  // For functional components, errors typically propagate up.
  React.useEffect(() => {
    const errorHandler = (error: ErrorEvent) => {
      console.error("Error caught by simplified boundary:", error.error);
      setHasError(true);
    };
    window.addEventListener('error', errorHandler);
    return () => {
      window.removeEventListener('error', errorHandler);
    };
  }, []);


  if (hasError) {
    return <div className="text-destructive p-4">An error occurred rendering this section. Please try refreshing.</div>;
  }
  return <>{children}</>;
};


export default function InventoryPage() {
  const { toast } = useToast();
  const {
    items: storeItems, locations: storeLocationsFromInventoryStore,
    addItem: addItemToStore, updateItem: updateItemInStore, batchUpdateItems,
    deleteItem: deleteItemFromStore, deleteMultipleItems,
    addLocation: addLocationToInventoryStore, deleteLocation: deleteLocationFromInventoryStore,
    updateLocation: updateLocationInInventoryStore,
    getLocationById, getItemById, deleteMultipleLocations,
    fetchItems, fetchLocations, isLoading: isLoadingInventoryStore, error: inventoryError
  } = useInventoryStore();

  const {
    categories, units, suppliers,
    fetchCategories, fetchUnits, fetchSuppliers,
  } = useSettingsStore();

  const uiStore = useUIDialogStore();
  const isInventoryImportProcessing = useUIDialogStore(state => state.isInventoryImportProcessing);

  const [currentPage, setCurrentPage] = React.useState(1);
  const [isClient, setIsClient] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState('');

  const [isDeleteLocationAlertDialogOpen, setIsDeleteLocationAlertDialogOpen] = React.useState(false);
  const [locationToDeleteId, setLocationToDeleteId] = React.useState<string | null>(null);

  const [selectedItemIds, setSelectedItemIds] = React.useState<string[]>([]);
  const [selectedLocationIds, setSelectedLocationIds] = React.useState<string[]>([]);
  const [isBatchDeleteItemDialogOpen, setIsBatchDeleteItemDialogOpen] = React.useState(false);
  const [isBatchDeleteLocationDialogOpen, setIsBatchDeleteLocationDialogOpen] = React.useState(false);

  const [exportMenuOpen, setExportMenuOpen] = React.useState(false);
  const [isExportMenuContextLoading, setIsExportMenuContextLoading] = React.useState(false);


  React.useEffect(() => {
    setIsClient(true);
    fetchItems();
    fetchLocations();
    fetchCategories();
    fetchUnits();
    fetchSuppliers();
  }, [fetchItems, fetchLocations, fetchCategories, fetchUnits, fetchSuppliers]);

  const addItemForm = useForm<ItemFormValues>({
    resolver: zodResolver(itemFormSchema),
    defaultValues: defaultItemFormValues,
  });

  const editItemForm = useForm<ItemFormValues>({
    resolver: zodResolver(itemFormSchema),
    defaultValues: defaultItemFormValues,
  });

  const batchEditItemForm = useForm<ItemBatchEditFormValues>({
    resolver: zodResolver(itemBatchEditFormSchema),
    defaultValues: {
      updateCategory: false, categoryId: "",
      updateUnit: false, unitId: "",
      updateLocation: false, locationId: "",
      updateSupplier: false, supplierId: "",
      updateReorderPoint: false, reorderPoint: 0,
    },
  });

  const addLocationForm = useForm<LocationFormValues>({
    resolver: zodResolver(locationFormSchema),
    defaultValues: { name: "", description: "" },
  });

  const editLocationForm = useForm<LocationFormValues>({
    resolver: zodResolver(locationFormSchema),
  });

  const locationToEdit = React.useMemo(() => uiStore.editingLocationId ? getLocationById(uiStore.editingLocationId) : null, [uiStore.editingLocationId, getLocationById]);
  const locationAboutToBeDeleted = React.useMemo(() => locationToDeleteId ? getLocationById(locationToDeleteId) : null, [locationToDeleteId, getLocationById]);

  React.useEffect(() => {
    if (!uiStore.editingItemId || !uiStore.isEditItemDialogOpen) {
      if (!uiStore.isEditItemDialogOpen) { 
        editItemForm.reset(defaultItemFormValues);
      }
      return;
    }
    const currentItem = getItemById(uiStore.editingItemId);
    if (currentItem) { 
      editItemForm.reset({
        name: getDisplayValue(currentItem.name),
        description: getDisplayValue(currentItem.description),
        quantity: currentItem.quantity,
        reorderPoint: currentItem.reorderPoint || 0,
        categoryId: currentItem.categoryId || "",
        unitId: currentItem.unitId || "",
        locationId: currentItem.locationId || null,
        supplierId: currentItem.supplierId || null,
      });
    } else {
      uiStore.closeEditItemDialog();
      toast({ title: "Error", description: "Item to edit was not found.", variant: "destructive"});
      editItemForm.reset(defaultItemFormValues);
    }
  }, [uiStore.editingItemId, uiStore.isEditItemDialogOpen]);


  React.useEffect(() => {
    if (!locationToEdit || !uiStore.isEditLocationDialogOpen) {
        if(!uiStore.isEditLocationDialogOpen) { 
             editLocationForm.reset({ name: "", description: "" });
        }
        return;
    }
    editLocationForm.reset({
        name: getDisplayValue(locationToEdit.name),
        description: getDisplayValue(locationToEdit.description),
    });
  }, [uiStore.editingLocationId, uiStore.isEditLocationDialogOpen, locationToEdit]); 


  const handleOpenAddItemDialogInternal = React.useCallback(() => {
    addItemForm.reset(defaultItemFormValues);
    uiStore.openAddItemDialog();
  }, [addItemForm, uiStore]);

  const handleAddItemSubmit = React.useCallback(async (values: ItemFormValues) => {
    try {
        const newItem = await addItemToStore(values);
        if (newItem) {
            toast({
              title: "Item Added",
              description: `Successfully added "${getDisplayValue(newItem.name)}" to inventory.`,
            });
            uiStore.closeAddItemDialog();
        } else {
             throw new Error(inventoryError || "Failed to add item.");
        }
    } catch (error: any) { 
         toast({ title: "Error Adding Item", description: error.message || "An unknown error occurred.", variant: "destructive" });
    }
  }, [addItemToStore, toast, uiStore, inventoryError]);

  const handleOpenEditItemDialogInternal = React.useCallback((itemId: string) => {
    const currentItem = getItemById(itemId);
    if (currentItem) {
      uiStore.openEditItemDialog(itemId);
    } else {
      toast({ title: "Error", description: "Item not found for editing.", variant: "destructive" });
    }
  }, [getItemById, uiStore, toast]);

  const handleEditItemSubmit = React.useCallback(async (values: ItemFormValues) => {
    if (!uiStore.editingItemId) {
      toast({ title: "Error", description: "Cannot update item, original not found.", variant: "destructive" });
      return;
    }
    try {
      const success = await updateItemInStore(uiStore.editingItemId, values);
      if (success) {
        const updatedItem = getItemById(uiStore.editingItemId);
        toast({
          title: "Item Updated",
          description: `Successfully updated "${getDisplayValue(updatedItem?.name)}".`,
        });
        uiStore.closeEditItemDialog();
      } else {
        throw new Error(inventoryError || "Failed to update item");
      }
    } catch (error: any) { 
      toast({
        title: "Error Updating Item",
        description: error.message || "An unknown error occurred",
        variant: "destructive",
      });
    }
  }, [uiStore, toast, updateItemInStore, getItemById, inventoryError]);


  const handleBatchEditItemSubmit = React.useCallback(async (values: ItemBatchEditFormValues) => {
    if (selectedItemIds.length === 0) {
      toast({ title: "No Items Selected", description: "Please select items to edit.", variant: "destructive" });
      return;
    }

    const updatesToApply: Partial<ItemFormValues> = {}; // Using ItemFormValues as the base for updates
    if (values.updateCategory && values.categoryId) updatesToApply.categoryId = values.categoryId;
    if (values.updateUnit && values.unitId) updatesToApply.unitId = values.unitId;
    if (values.updateLocation && values.locationId) updatesToApply.locationId = values.locationId;
    if (values.updateSupplier && values.supplierId) updatesToApply.supplierId = values.supplierId;
    if (values.updateReorderPoint && values.reorderPoint !== undefined) updatesToApply.reorderPoint = values.reorderPoint;


    if (Object.keys(updatesToApply).length === 0) {
      toast({ title: "No Changes Selected", description: "Please select fields to update and provide new values.", variant: "default" });
      return;
    }

    try {
      const success = await batchUpdateItems(selectedItemIds, updatesToApply);
      if (success) {
        toast({ title: "Items Batch Updated", description: `${selectedItemIds.length} item(s) have been updated.` });
        uiStore.closeBatchEditItemDialog();
        batchEditItemForm.reset();
        setSelectedItemIds([]);
      } else {
        throw new Error(inventoryError || "An error occurred during batch update.");
      }
    } catch (error: any) { 
      toast({ title: "Batch Update Error", description: error.message || "An unexpected error occurred.", variant: "destructive" });
    }
  }, [selectedItemIds, toast, batchUpdateItems, uiStore, batchEditItemForm, inventoryError]);

  const handleOpenAddLocationDialogInternal = React.useCallback(() => {
    addLocationForm.reset({ name: "", description: ""});
    uiStore.openAddLocationDialog();
  }, [addLocationForm, uiStore]);

  const handleAddLocationSubmit = React.useCallback(async (values: LocationFormValues) => {
    try {
        const newLocation = await addLocationToInventoryStore(values);
        if (newLocation) {
          toast({ title: "Location Added", description: `"${getDisplayValue(newLocation.name)}" has been added.` });
          uiStore.closeAddLocationDialog();
        } else {
          throw new Error(inventoryError || "Location name might already exist or is invalid.");
        }
    } catch (error: any) { 
      toast({ title: "Error Adding Location", description: error.message || "An unknown error occurred.", variant: "destructive" });
    }
  }, [addLocationToInventoryStore, toast, uiStore, inventoryError]);

  const handleDeleteLocationConfirmation = React.useCallback((locationId: string) => {
    setLocationToDeleteId(locationId);
    setIsDeleteLocationAlertDialogOpen(true);
  }, []);

  const executeDeleteLocation = React.useCallback(async () => {
    if (locationAboutToBeDeleted) {
      const itemsInLocation = storeItems.filter(item => item.locationId === locationAboutToBeDeleted.id);
      if (itemsInLocation.length > 0) {
          toast({
              title: "Cannot Delete Location",
              description: `Location "${getDisplayValue(locationAboutToBeDeleted.name)}" cannot be deleted because it has ${itemsInLocation.length} item(s) assigned to it. Please reassign items first.`,
              variant: "destructive",
              duration: 7000,
          });
          setIsDeleteLocationAlertDialogOpen(false);
          setLocationToDeleteId(null);
          return;
      }
      try {
        const success = await deleteLocationFromInventoryStore(locationAboutToBeDeleted.id);
        if (success) {
          toast({ title: "Location Deleted", description: `"${getDisplayValue(locationAboutToBeDeleted.name)}" has been removed.` });
        } else {
          throw new Error(inventoryError || "Failed to delete location.");
        }
      } catch (error: any) { 
         toast({ title: "Error Deleting Location", description: error.message || "An unexpected error occurred.", variant: "destructive" });
      }
      setIsDeleteLocationAlertDialogOpen(false);
      setLocationToDeleteId(null);
    }
  }, [locationAboutToBeDeleted, storeItems, toast, deleteLocationFromInventoryStore, inventoryError]);

  const handleOpenEditLocationDialogInternal = React.useCallback((locationId: string) => {
     const currentLoc = getLocationById(locationId);
     if (currentLoc) {
        uiStore.openEditLocationDialog(locationId);
     } else {
        toast({ title: "Error", description: "Location not found for editing.", variant: "destructive" });
     }
  }, [getLocationById, uiStore, toast]);

  const handleEditLocationSubmit = React.useCallback(async (values: LocationFormValues) => {
    if (!locationToEdit || !uiStore.editingLocationId) {
        return;
    }
    try {
      const success = await updateLocationInInventoryStore(uiStore.editingLocationId, values);
      if(success) {
          const updatedLoc = getLocationById(uiStore.editingLocationId);
          toast({ title: "Location Updated", description: `"${getDisplayValue(updatedLoc?.name)}" has been updated.` });
          uiStore.closeEditLocationDialog();
      } else {
          throw new Error(inventoryError || "Failed to update location.");
      }
    } catch (error: any) { 
        toast({ title: "Error Updating Location", description: error.message || "An unexpected error occurred.", variant: "destructive" });
    }
  }, [locationToEdit, uiStore, updateLocationInInventoryStore, getLocationById, toast, inventoryError]);

  const itemsForDisplay = React.useMemo(() => {
    if (!isClient) return [];
    return storeItems.map(item => {
      const category = categories.find(c => c.id === item.categoryId);
      const unit = units.find(u => u.id === item.unitId);
      const location = storeLocationsFromInventoryStore.find(l => l.id === item.locationId);
      const supplier = suppliers.find(s => s.id === item.supplierId);
      
      return {
        ...item,
        name: getDisplayValue(item.name),
        description: getDisplayValue(item.description),
        category: category ? getDisplayValue(category.name) : 'N/A',
        unit: unit ? getDisplayValue(unit.name) : 'N/A',
        location: location ? getDisplayValue(location.name) : 'N/A',
        supplier: supplier ? getDisplayValue(supplier.name) : 'N/A',
      };
    });
  }, [isClient, storeItems, categories, units, storeLocationsFromInventoryStore, suppliers]);


  const locationsForDisplay = React.useMemo(() => {
    if(!isClient) return [];
    return storeLocationsFromInventoryStore.map(loc => ({
        ...loc,
        name: getDisplayValue(loc.name),
        description: getDisplayValue(loc.description),
    }));
  }, [isClient, storeLocationsFromInventoryStore]);


  const filteredAndSortedItems = React.useMemo(() => {
    let filtered = itemsForDisplay;
    if (searchTerm) {
      const lowerSearchTerm = searchTerm.toLowerCase();
      filtered = itemsForDisplay.filter(item =>
        getDisplayValue(item.name).toLowerCase().includes(lowerSearchTerm) ||
        (getDisplayValue(item.description)).toLowerCase().includes(lowerSearchTerm) ||
        (getDisplayValue(item.category)).toLowerCase().includes(lowerSearchTerm) ||
        (getDisplayValue(item.location)).toLowerCase().includes(lowerSearchTerm) ||
        (getDisplayValue(item.supplier)).toLowerCase().includes(lowerSearchTerm)
      );
    }
    return filtered.sort((a, b) => getDisplayValue(a.name).localeCompare(getDisplayValue(b.name)));
  }, [itemsForDisplay, searchTerm]);


  const totalItemPages = Math.ceil(filteredAndSortedItems.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentDisplayItems = React.useMemo(() => filteredAndSortedItems.slice(startIndex, endIndex), [filteredAndSortedItems, startIndex, endIndex]);

  const handlePreviousPage = React.useCallback(() => {
    setCurrentPage((prev) => Math.max(prev - 1, 1));
    setSelectedItemIds([]);
  }, [])
  const handleNextPage = React.useCallback(() => {
    setCurrentPage((prev) => Math.min(prev + 1, totalItemPages));
    setSelectedItemIds([]);
  }, [totalItemPages])

  const executeBatchDeleteItem = React.useCallback(async () => {
    try {
        const success = await deleteMultipleItems(selectedItemIds);
        if(success) {
          toast({
            title: `${selectedItemIds.length} Item(s) Deleted`,
            description: "Selected items have been removed from inventory.",
          });
          setIsBatchDeleteItemDialogOpen(false);
          setSelectedItemIds([]);
        } else {
           throw new Error(inventoryError || "An error occurred during batch delete.");
        }
    } catch (error: any) { 
       toast({ title: "Batch Delete Error", description: error.message || "An unexpected error occurred.", variant: "destructive" });
    }
  }, [deleteMultipleItems, selectedItemIds, toast, inventoryError]);

  const handleBatchDeleteLocation = React.useCallback(async () => {
    try {
     const success = await deleteMultipleLocations(selectedLocationIds);
        if (success) {
            toast({
              title: `${selectedLocationIds.length} Location(s) Deleted`,
              description: "Selected locations have been removed.",
            });
            setIsBatchDeleteLocationDialogOpen(false);
            setSelectedLocationIds([]);
        } else {
             throw new Error(inventoryError || "An error occurred. Some locations might not be deletable if they contain items.");
        }
    } catch (error: any) { 
        toast({ title: "Batch Delete Location Error", description: error.message || "An unknown error occurred.", variant: "destructive" });
    }
  }, [deleteMultipleLocations, selectedLocationIds, toast, inventoryError]);

  const handleSelectAllLocations = React.useCallback((checked: boolean | 'indeterminate') => {
    if (checked === true) {
      setSelectedLocationIds(locationsForDisplay.map(loc => loc.id));
    } else {
      setSelectedLocationIds([]);
    }
  }, [locationsForDisplay]);

  const handleSelectLocation = React.useCallback((locationId: string, checked: boolean) => {
    if (checked) {
      setSelectedLocationIds(prev => [...prev, locationId]);
    } else {
      setSelectedLocationIds(prev => prev.filter(id => id !== locationId));
    }
  }, []);

  const pageIsLoading = React.useMemo(
    () => isLoadingInventoryStore || isInventoryImportProcessing,
    [isLoadingInventoryStore, isInventoryImportProcessing]
  );

  const handleExportMenuOpenChange = React.useCallback((open: boolean) => {
    setExportMenuOpen(open);
    if (open) {
      setIsExportMenuContextLoading(pageIsLoading); // Set context loading based on current pageIsLoading when menu opens
    }
  }, [pageIsLoading]); // Dependency ensures this callback is recreated if pageIsLoading changes
  
  const handleExportDecryptedInventoryCSV = React.useCallback(() => {
    if (isExportMenuContextLoading) return; // Guard against re-triggering if already processing (using the captured context)
    
    setIsExportMenuContextLoading(true); // Use the context-specific loading state
    try {
      const itemsToExport = storeItems.map(item => {
        const categoryObj = categories.find(c => c.id === item.categoryId);
        const unitObj = units.find(u => u.id === item.unitId);
        const locationObj = storeLocationsFromInventoryStore.find(l => l.id === item.locationId);
        const supplierObj = suppliers.find(s => s.id === item.supplierId);
        return {
            Name: getDisplayValue(item.name),
            Category: categoryObj ? getDisplayValue(categoryObj.name) : 'N/A',
            Quantity: item.quantity,
            Unit: unitObj ? getDisplayValue(unitObj.name) : 'N/A',
            'Reorder Point': item.reorderPoint,
            Location: locationObj ? getDisplayValue(locationObj.name) : 'N/A',
            Supplier: supplierObj ? getDisplayValue(supplierObj.name) : 'N/A',
            Description: getDisplayValue(item.description) || '',
            'Last Updated': safeFormatDate(item.updatedAt),
        };
      });

      if (itemsToExport.length === 0) {
        toast({ title: "No Data", description: "There is no inventory data to export.", variant: "destructive" });
        return; 
      }

      const now = new Date();
      const dateString = now.toISOString().split('T')[0];
      const timeString = now.toTimeString().split(' ')[0].replace(/:/g, '-');
      const filename = `inventory_export_${dateString}_${timeString}.csv`;

      exportDataToCSV(itemsToExport, filename);
      toast({ title: "Inventory Exported", description: "Inventory data has been exported to CSV."});
    } finally {
      setIsExportMenuContextLoading(false); // Reset the context-specific loading state
      setExportMenuOpen(false); // Close the menu
    }
  }, [isExportMenuContextLoading, storeItems, categories, units, storeLocationsFromInventoryStore, suppliers, toast]);


  const isSelectAllLocationsIndeterminate = selectedLocationIds.length > 0 && selectedLocationIds.length < locationsForDisplay.length;
  const isSelectAllLocationsChecked = locationsForDisplay.length > 0 && selectedLocationIds.length === locationsForDisplay.length;

  let selectAllLocationsCheckedState: boolean | 'indeterminate' = false;
  if (isClient) {
    if (isSelectAllLocationsIndeterminate) {
      selectAllLocationsCheckedState = 'indeterminate';
    } else if (isSelectAllLocationsChecked) {
      selectAllLocationsCheckedState = true;
    }
  }
  

  if (isLoadingInventoryStore && !isClient) {
    return (
      <fm.div className="flex flex-col gap-6 md:gap-8 w-full">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <Skeleton className="h-10 w-1/3 rounded-md" />
            <Skeleton className="h-10 w-24 rounded-md" />
        </div>
        <Card>
            <CardHeader className="relative">
              <Skeleton className="h-6 w-1/4 rounded-md" />
              <Skeleton className="h-4 w-1/2 mt-2 rounded-md" />
            </CardHeader>
            <CardContent>
                <Skeleton className="h-10 w-full mb-6 rounded-md" />
                <Skeleton className="h-96 w-full rounded-md" />
            </CardContent>
        </Card>
         <Card>
            <CardHeader><Skeleton className="h-6 w-1/4 rounded-md" /><Skeleton className="h-4 w-1/2 mt-2 rounded-md" /></CardHeader>
            <CardContent>
                <Skeleton className="h-48 w-full rounded-md" />
            </CardContent>
        </Card>
      </fm.div>
    );
  }


  return (
    <ErrorBoundaryWrapper>
      <fm.div
        className="flex flex-col gap-6 md:gap-8 w-full"
        variants={pageVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <h1 className="text-2xl sm:text-3xl font-bold">Inventory Management</h1>
          <div className="flex flex-wrap gap-2 w-full sm:w-auto">
            <Button 
              onClick={handleOpenAddItemDialogInternal} 
              className="w-full sm:w-auto" 
              disabled={pageIsLoading}
              aria-busy={pageIsLoading}
            >
              <PlusCircle className="mr-2 h-4 w-4" /> Add Item
            </Button>
          </div>
        </div>

        {/* Inventory Table Card */}
        <Card>
          <CardHeader className="relative">
            <CardTitle>Current Stock</CardTitle>
            <CardDescription>Overview of all items currently in your inventory.</CardDescription>
          </CardHeader>
          <CardContent>
            {/* Search and Actions */}
            <div className="flex flex-col sm:flex-row items-center gap-4 mb-6">
              <div className="relative w-full sm:max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search items (name, desc, category, location, supplier)..."
                  value={searchTerm}
                  onChange={(e) => { 
                    setSearchTerm(e.target.value); 
                    setCurrentPage(1); 
                  }}
                  className="pl-10 w-full"
                  disabled={pageIsLoading && isClient}
                />
              </div>
              
              {/* Action Buttons */}
              <div className="flex flex-wrap gap-2 w-full sm:w-auto sm:ml-auto">
                {selectedItemIds.length > 0 && isClient && (
                  <>
                    <Button 
                      variant="outline" 
                      onClick={uiStore.openBatchEditItemDialog} 
                      className="w-full xs:w-auto" 
                      disabled={pageIsLoading}
                      aria-busy={pageIsLoading}
                    >
                      <Edit className="mr-2 h-4 w-4" /> Batch Edit ({selectedItemIds.length})
                    </Button>
                    <Button 
                      variant="destructive" 
                      onClick={() => setIsBatchDeleteItemDialogOpen(true)} 
                      className="w-full xs:w-auto" 
                      disabled={pageIsLoading}
                      aria-busy={pageIsLoading}
                    >
                      <Trash2 className="mr-2 h-4 w-4" /> Delete ({selectedItemIds.length})
                    </Button>
                  </>
                )}
                
                <Button 
                  onClick={uiStore.openInventoryImportDialog} 
                  variant="outline" 
                  className="w-full xs:w-auto" 
                  disabled={pageIsLoading}
                  aria-busy={pageIsLoading}
                >
                  <Upload className="mr-2 h-4 w-4" /> Import Items
                </Button>
                
                 {/* Export Dropdown */}
                <DropdownMenu open={exportMenuOpen} onOpenChange={handleExportMenuOpenChange}>
                  <DropdownMenuTrigger
                    className={cn(buttonVariants({ variant: "outline" }), "w-full xs:w-auto")}
                    disabled={pageIsLoading} // Trigger disabled by general page loading
                  >
                    <FileDown className="mr-2 h-4 w-4" /> Export Options
                    {isExportMenuContextLoading && <span className="ml-2">...</span>} 
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>Export Inventory As</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem 
                      onSelect={() => {
                        // No need to setExportMenuOpen(false) here if onOpenChange handles it
                        setTimeout(handleExportDecryptedInventoryCSV, 0);
                      }}
                      disabled={isExportMenuContextLoading} // Item disabled by its context loading state
                    >
                      CSV File
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            {/* Error Display */}
            {inventoryError && isClient && (
              <p className="text-destructive text-center mb-4">
                Error: {inventoryError}
              </p>
            )}

            {/* Inventory Table */}
            <InventoryItemsTable
              items={currentDisplayItems}
              isLoading={isLoadingInventoryStore && isClient}
              selectedItems={selectedItemIds}
              onSelectedItemsChange={setSelectedItemIds}
              startIndex={startIndex}
              onEditItem={handleOpenEditItemDialogInternal}
            />

            {/* Pagination */}
            {isClient && totalItemPages > 1 && !isLoadingInventoryStore && (
              <div className="flex flex-col sm:flex-row items-center justify-between space-y-2 sm:space-y-0 pt-4">
                <span className="text-sm text-muted-foreground mb-2 sm:mb-0">
                  Page {currentPage} of {totalItemPages} ({filteredAndSortedItems.length} item(s))
                </span>
                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handlePreviousPage}
                    disabled={currentPage === 1 || (isLoadingInventoryStore && isClient)}
                    aria-busy={isLoadingInventoryStore && isClient}
                  >
                    <ChevronLeft className="h-4 w-4 md:mr-1" /><span className="hidden md:inline">Previous</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleNextPage}
                    disabled={currentPage === totalItemPages || (isLoadingInventoryStore && isClient)}
                     aria-busy={isLoadingInventoryStore && isClient}
                  >
                    <span className="hidden md:inline">Next</span><ChevronRight className="h-4 w-4 md:ml-1" />
                  </Button>
                </div>
              </div>
            )}
             {!isClient && filteredAndSortedItems.length === 0 && storeItems.length > 0 && totalItemPages > 1 && (
                <div className="pt-4 flex flex-col sm:flex-row items-center justify-between space-y-2 sm:space-y-0 min-h-[52px]">
                    <Skeleton className="h-5 w-20 rounded-md" />
                    <div className="flex space-x-2">
                        <Skeleton className="h-9 w-[90px] rounded-md" />
                        <Skeleton className="h-9 w-[70px] rounded-md" />
                    </div>
                </div>
            )}
          </CardContent>
        </Card>

        {/* Location Management Card */}
        <Card>
          <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between space-y-2 sm:space-y-0 pb-2">
            <div className="flex-grow">
              <CardTitle>Storage Locations</CardTitle>
              <CardDescription>Manage where your inventory items are stored.</CardDescription>
            </div>
            <div className="flex gap-2 w-full sm:w-auto pt-2 sm:pt-0">
              {selectedLocationIds.length > 0 && isClient && (
                <Button 
                  variant="destructive" 
                  size="sm" 
                  onClick={() => setIsBatchDeleteLocationDialogOpen(true)} 
                  className="w-full sm:w-auto" 
                  disabled={pageIsLoading}
                  aria-busy={pageIsLoading}
                >
                  <Trash2 className="mr-2 h-4 w-4" /> Delete ({selectedLocationIds.length}) Location(s)
                </Button>
              )}
              <Button 
                size="sm" 
                className="w-full sm:w-auto" 
                onClick={handleOpenAddLocationDialogInternal} 
                disabled={pageIsLoading}
                aria-busy={pageIsLoading}
              >
                <PlusCircle className="mr-2 h-4 w-4" /> Add Location
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {/* Locations Table */}
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead padding="checkbox" className="w-[40px] sm:w-auto">
                    <Checkbox
                      checked={selectAllLocationsCheckedState}
                      onCheckedChange={handleSelectAllLocations}
                      aria-label="Select all locations"
                      disabled={!isClient || locationsForDisplay.length === 0 || (isLoadingInventoryStore && isClient)}
                    />
                  </TableHead>
                  <TableHead className="w-[50px]">No.</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead className="hidden sm:table-cell">Description</TableHead>
                  <TableHead className="text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingInventoryStore && isClient ? (
                  Array(3).fill(null).map((_, index) => (
                    <TableRow key={`skel-loc-${index}`}>
                      <TableCell><Skeleton className="h-5 w-5 rounded-md"/></TableCell>
                      <TableCell><Skeleton className="h-5 w-10 rounded-md"/></TableCell>
                      <TableCell><Skeleton className="h-5 w-32 rounded-md"/></TableCell>
                      <TableCell className="hidden sm:table-cell"><Skeleton className="h-5 w-48 rounded-md"/></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-8 w-8 rounded-md"/></TableCell>
                    </TableRow>
                  ))
                ) : isClient && locationsForDisplay.length > 0 ? (
                  locationsForDisplay.map((location, index) => (
                    <TableRow 
                      key={location.id} 
                      data-state={selectedLocationIds.includes(location.id) ? "selected" : undefined}
                    >
                      <TableCell padding="checkbox">
                        <Checkbox
                          checked={selectedLocationIds.includes(location.id)}
                          onCheckedChange={(checked) => handleSelectLocation(location.id, Boolean(checked))}
                          aria-label={`Select location ${getDisplayValue(location.name)}`}
                          disabled={!isClient || pageIsLoading}
                          aria-busy={pageIsLoading}
                        />
                      </TableCell>
                      <TableCell>{index + 1}</TableCell>
                      <TableCell className="font-medium">{getDisplayValue(location.name)}</TableCell>
                      <TableCell className="hidden sm:table-cell">
                        {getDisplayValue(location.description) ?? '-'}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button 
                              aria-haspopup="true" 
                              size="icon" 
                              variant="ghost" 
                              disabled={pageIsLoading}
                              aria-busy={pageIsLoading}
                            >
                              <MoreHorizontal className="h-4 w-4" />
                              <span className="sr-only">
                                Toggle location menu for {getDisplayValue(location.name)}
                              </span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem 
                              onClick={() => handleOpenEditLocationDialogInternal(location.id)} 
                              disabled={pageIsLoading}
                            >
                              <FileEdit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onSelect={() => handleDeleteLocationConfirmation(location.id)}
                              className="text-destructive focus:text-destructive focus:bg-destructive/10"
                              disabled={pageIsLoading}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                      {isClient ? "No storage locations defined. Add one to get started." : "Loading locations..."}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Add Item Dialog */}
        <Dialog open={uiStore.isAddItemDialogOpen} onOpenChange={(isOpen) => { if (!isOpen) { uiStore.closeAddItemDialog(); addItemForm.reset(defaultItemFormValues); }}}>
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add New Inventory Item</DialogTitle>
              <DialogDescription>Fill in the details for the new inventory item.</DialogDescription>
            </DialogHeader>
            <RHFFormProvider {...addItemForm}>
              <form onSubmit={addItemForm.handleSubmit(handleAddItemSubmit)} className="space-y-0">
                <ItemForm
                  form={addItemForm}
                  categories={categories}
                  units={units}
                  locations={locationsForDisplay}
                  suppliers={suppliers}
                  isEditing={false}
                />
                <DialogFooter className="pt-6">
                  <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
                  <Button 
                    type="submit" 
                    disabled={addItemForm.formState.isSubmitting || pageIsLoading}
                    aria-busy={addItemForm.formState.isSubmitting || pageIsLoading}
                  >
                    {addItemForm.formState.isSubmitting || pageIsLoading ? "Adding..." : "Add Item"}
                  </Button>
                </DialogFooter>
              </form>
            </RHFFormProvider>
          </DialogContent>
        </Dialog>

        {/* Edit Item Dialog */}
        <Dialog open={uiStore.isEditItemDialogOpen} onOpenChange={(isOpen) => { if (!isOpen) { uiStore.closeEditItemDialog(); editItemForm.reset(defaultItemFormValues); }}}>
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Edit "{getDisplayValue(editItemForm.getValues().name) || 'Item'}"</DialogTitle>
              <DialogDescription>Modify the details for this inventory item.</DialogDescription>
            </DialogHeader>
            {uiStore.editingItemId && getItemById(uiStore.editingItemId) ? (
              <RHFFormProvider {...editItemForm}>
                <form onSubmit={editItemForm.handleSubmit(handleEditItemSubmit)} className="space-y-0">
                  <ItemForm
                    form={editItemForm}
                    categories={categories}
                    units={units}
                    locations={locationsForDisplay}
                    suppliers={suppliers}
                    isEditing={true}
                  />
                  <DialogFooter className="pt-6">
                    <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
                    <Button 
                      type="submit" 
                      disabled={editItemForm.formState.isSubmitting || pageIsLoading}
                      aria-busy={editItemForm.formState.isSubmitting || pageIsLoading}
                    >
                      {editItemForm.formState.isSubmitting || pageIsLoading ? "Saving..." : <><Save className="mr-2 h-4 w-4" /> Save Changes</>}
                    </Button>
                  </DialogFooter>
                </form>
              </RHFFormProvider>
            ) : (
              <div className="py-10 text-center text-muted-foreground">Loading item details...</div>
            )}
          </DialogContent>
        </Dialog>

        {/* Batch Edit Dialog */}
        <InventoryBatchEditDialog
          isOpen={uiStore.isBatchEditItemDialogOpen}
          onClose={() => { uiStore.closeBatchEditItemDialog(); batchEditItemForm.reset(); }}
          form={batchEditItemForm}
          onSubmit={handleBatchEditItemSubmit}
          selectedItemCount={selectedItemIds.length}
          inventoryLocations={locationsForDisplay}
          categories={categories}
          units={units}
          suppliers={suppliers}
        />

        {/* Add Location Dialog */}
        <Dialog open={uiStore.isAddLocationDialogOpen} onOpenChange={(isOpen) => {if (!isOpen) { uiStore.closeAddLocationDialog(); addLocationForm.reset({name: "", description:""}); }}}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Add New Location</DialogTitle>
              <DialogDescription>Enter the details for the new storage location.</DialogDescription>
            </DialogHeader>
            <RHFFormProvider {...addLocationForm}>
              <form onSubmit={addLocationForm.handleSubmit(handleAddLocationSubmit)} className="space-y-4 py-4">
                <FormField
                  control={addLocationForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem className="grid grid-cols-1 sm:grid-cols-4 items-center gap-x-4 gap-y-2">
                      <FormLabel className="sm:text-right">Name *</FormLabel>
                      <FormControl className="sm:col-span-3">
                        <Input placeholder="e.g., Science Lab - Cabinet 1" {...field} />
                      </FormControl>
                      <FormMessage className="sm:col-span-3 sm:col-start-2" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={addLocationForm.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem className="grid grid-cols-1 sm:grid-cols-4 items-center gap-x-4 gap-y-2">
                      <FormLabel className="sm:text-right">Description</FormLabel>
                      <FormControl className="sm:col-span-3">
                        <Input placeholder="Optional details" {...field} value={field.value ?? ''} />
                      </FormControl>
                      <FormMessage className="sm:col-span-3 sm:col-start-2" />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
                  <Button 
                    type="submit" 
                    disabled={addLocationForm.formState.isSubmitting || isLoadingInventoryStore}
                    aria-busy={addLocationForm.formState.isSubmitting || isLoadingInventoryStore}
                  >
                    {addLocationForm.formState.isSubmitting || isLoadingInventoryStore ? "Adding..." : "Add Location"}
                  </Button>
                </DialogFooter>
              </form>
            </RHFFormProvider>
          </DialogContent>
        </Dialog>

        {/* Edit Location Dialog */}
        <Dialog open={uiStore.isEditLocationDialogOpen} onOpenChange={(isOpen) => { if (!isOpen) { uiStore.closeEditLocationDialog(); editLocationForm.reset({name:"", description:""}); }}}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Edit Location</DialogTitle>
              <DialogDescription>Update the details for "{getDisplayValue(locationToEdit?.name) || 'Location'}".</DialogDescription>
            </DialogHeader>
            {locationToEdit ? (
              <RHFFormProvider {...editLocationForm}>
                <form onSubmit={editLocationForm.handleSubmit(handleEditLocationSubmit)} className="space-y-4 py-4">
                  <FormField
                    control={editLocationForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem className="grid grid-cols-1 sm:grid-cols-4 items-center gap-x-4 gap-y-2">
                        <FormLabel className="sm:text-right">Name *</FormLabel>
                        <FormControl className="sm:col-span-3">
                          <Input {...field} />
                        </FormControl>
                        <FormMessage className="sm:col-span-3 sm:col-start-2" />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={editLocationForm.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem className="grid grid-cols-1 sm:grid-cols-4 items-center gap-x-4 gap-y-2">
                        <FormLabel className="sm:text-right">Description</FormLabel>
                        <FormControl className="sm:col-span-3">
                          <Input {...field} value={field.value ?? ''}/>
                        </FormControl>
                        <FormMessage className="sm:col-span-3 sm:col-start-2" />
                      </FormItem>
                    )}
                  />
                  <DialogFooter>
                    <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
                    <Button 
                      type="submit" 
                      disabled={editLocationForm.formState.isSubmitting || isLoadingInventoryStore}
                      aria-busy={editLocationForm.formState.isSubmitting || isLoadingInventoryStore}
                    >
                      {editLocationForm.formState.isSubmitting || isLoadingInventoryStore ? "Saving..." : "Save Changes"}
                    </Button>
                  </DialogFooter>
                </form>
              </RHFFormProvider>
            ) : (
              <div className="py-10 text-center text-muted-foreground">Loading location details...</div>
            )}
          </DialogContent>
        </Dialog>

        {/* Delete Location Alert Dialog */}
        {locationAboutToBeDeleted && (
          <AlertDialog open={isDeleteLocationAlertDialogOpen} onOpenChange={(isOpen) => {setIsDeleteLocationAlertDialogOpen(isOpen); if(!isOpen) setLocationToDeleteId(null);}}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. Deleting "{getDisplayValue(locationAboutToBeDeleted.name)}" will remove it permanently.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel onClick={() => {setIsDeleteLocationAlertDialogOpen(false); setLocationToDeleteId(null);}}>Cancel</AlertDialogCancel>
                <AlertDialogAction 
                  onClick={executeDeleteLocation} 
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90" 
                  disabled={isLoadingInventoryStore}
                  aria-busy={isLoadingInventoryStore}
                >
                  {isLoadingInventoryStore ? "Deleting..." : "Delete"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}

        {/* Batch Delete Items Alert Dialog */}
        <AlertDialog open={isBatchDeleteItemDialogOpen} onOpenChange={setIsBatchDeleteItemDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Selected Items?</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete {selectedItemIds.length} item(s)? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction 
                onClick={executeBatchDeleteItem} 
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90" 
                disabled={isLoadingInventoryStore}
                aria-busy={isLoadingInventoryStore}
              >
                {isLoadingInventoryStore ? "Deleting..." : "Delete Items"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Batch Delete Locations Alert Dialog */}
        <AlertDialog open={isBatchDeleteLocationDialogOpen} onOpenChange={setIsBatchDeleteLocationDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Selected Locations?</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete {selectedLocationIds.length} location(s)? This action cannot be undone.
                Locations with items assigned cannot be deleted (this will be checked on the server).
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction 
                onClick={handleBatchDeleteLocation} 
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90" 
                disabled={isLoadingInventoryStore}
                aria-busy={isLoadingInventoryStore}
              >
                {isLoadingInventoryStore ? "Deleting..." : "Delete Locations"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Inventory Import Dialog */}
        <InventoryImportDialog
          isOpen={uiStore.isInventoryImportDialogOpen}
          onClose={() => { uiStore.closeInventoryImportDialog(); }}
        />

      </fm.div>
    </ErrorBoundaryWrapper>
  );
}

    