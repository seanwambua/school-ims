
'use client';

import * as React from 'react';
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PlusCircle, Trash2, ChevronLeft, ChevronRight, Save, Upload, FileDown, Edit, Search, Lock, Unlock, MoreHorizontal, FileEdit } from "lucide-react";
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
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
  RHFFormProvider,
} from "@/components/ui/form";
import InventoryItemsTable from '@/components/inventory-items-table';
import { ItemForm } from '@/components/item-form';
import { itemFormSchema, type ItemFormValues, locationFormSchema, type LocationFormValues, itemBatchEditFormSchema, type ItemBatchEditFormValues } from '@/lib/schemas';
import { useInventoryStore, useSettingsStore, useUIDialogStore } from '@/lib/store';
import { useToast } from "@/hooks/use-toast";
import type { Item, StorageLocation, BatchItemUpdates as BatchItemUpdatesType } from "@/lib/types";
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from "@/components/ui/checkbox";
import { InventoryImportDialog } from '@/components/inventory-import-dialog';
import { InventoryBatchEditDialog } from '@/components/inventory-batch-edit-dialog';
import { exportDataToCSV, downloadTextFile, mockEncrypt, safeFormatDate, getDisplayValue, prepareValueForStorage, prepareOptionalValueForStorage } from '@/lib/utils';
import { getEncryptionStatus, ENCRYPTION_PREFIX } from '@/lib/localStorageEncryptionService';
import { motion as fm } from "framer-motion";


const ITEMS_PER_PAGE = 10;
const defaultItemFormValues: ItemFormValues = {
    name: "", description: "", category: "", quantity: 0, unit: "",
    reorderPoint: 0, location: "", supplier: "",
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

export default function InventoryPage() {
  const { toast } = useToast();
  const {
    items: storeItems, locations: storeLocations,
    addItem: addItemToStore, updateItem: updateItemInStore, batchUpdateItems,
    deleteItem: deleteItemFromStore, deleteMultipleItems,
    addLocation: addLocationToStore, deleteLocation: deleteLocationFromStore,
    updateLocation: updateLocationInStore,
    getLocationById, getItemById, deleteMultipleLocations,
    fetchItems, isLoading: isLoadingInventory, error: inventoryError
  } = useInventoryStore();

  const { categories, units, suppliers: settingsSuppliers, addCategory, addUnit, addSupplier } = useSettingsStore();
  const uiStore = useUIDialogStore();

  const [currentPage, setCurrentPage] = React.useState(1);
  const [isClient, setIsClient] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState('');

  const [isDeleteLocationAlertDialogOpen, setIsDeleteLocationAlertDialogOpen] = React.useState(false);
  const [locationToDeleteId, setLocationToDeleteId] = React.useState<string | null>(null);

  const [selectedItemIds, setSelectedItemIds] = React.useState<string[]>([]);
  const [selectedLocationIds, setSelectedLocationIds] = React.useState<string[]>([]);
  const [isBatchDeleteItemDialogOpen, setIsBatchDeleteItemDialogOpen] = React.useState(false);
  const [isBatchDeleteLocationDialogOpen, setIsBatchDeleteLocationDialogOpen] = React.useState(false);


  React.useEffect(() => {
    setIsClient(true);
    fetchItems();
  }, [fetchItems]);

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
      updateCategory: false, category: "",
      updateUnit: false, unit: "",
      updateLocation: false, location: "",
      updateSupplier: false, supplier: "",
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

  const locationToEdit = uiStore.editingLocationId ? getLocationById(uiStore.editingLocationId) : null;
  const locationAboutToBeDeleted = locationToDeleteId ? getLocationById(locationToDeleteId) : null;

 React.useEffect(() => {
    if (uiStore.editingItemId && uiStore.isEditItemDialogOpen) {
      const currentItem = getItemById(uiStore.editingItemId);
      if (currentItem) {
        editItemForm.reset({
          name: getDisplayValue(currentItem.name),
          description: getDisplayValue(currentItem.description),
          category: getDisplayValue(currentItem.category),
          quantity: currentItem.quantity, // quantity is not encrypted
          unit: getDisplayValue(currentItem.unit),
          reorderPoint: currentItem.reorderPoint || 0, // reorderPoint is not encrypted
          location: getDisplayValue(currentItem.location),
          supplier: getDisplayValue(currentItem.supplier),
        });
      }
    } else if (!uiStore.isEditItemDialogOpen) {
        editItemForm.reset(defaultItemFormValues);
    }
  }, [uiStore.editingItemId, uiStore.isEditItemDialogOpen, getItemById, editItemForm]);


  React.useEffect(() => {
    if (locationToEdit && uiStore.isEditLocationDialogOpen) {
        editLocationForm.reset({
            name: getDisplayValue(locationToEdit.name),
            description: getDisplayValue(locationToEdit.description),
        });
    }
  }, [locationToEdit, uiStore.isEditLocationDialogOpen, editLocationForm]);

  const handleOpenAddItemDialogInternal = () => {
    addItemForm.reset(defaultItemFormValues);
    uiStore.openAddItemDialog();
  };

  const handleAddItemSubmit = (values: ItemFormValues) => {
    const dataToStore: ItemFormValues = {
        ...values,
        name: prepareValueForStorage(values.name)!, // Name is required
        description: prepareOptionalValueForStorage(values.description),
        category: prepareValueForStorage(values.category)!, // Category is required
        unit: prepareValueForStorage(values.unit)!, // Unit is required
        location: prepareOptionalValueForStorage(values.location),
        supplier: prepareOptionalValueForStorage(values.supplier),
    };
    const newItem = addItemToStore(dataToStore);
    toast({
      title: "Item Added",
      description: `Successfully added "${values.name}" to inventory.`,
    });
    uiStore.closeAddItemDialog();
  };

  const handleOpenEditItemDialogInternal = (itemId: string) => {
    const currentItem = getItemById(itemId);
    if (currentItem) {
      uiStore.openEditItemDialog(itemId);
    } else {
      toast({ title: "Error", description: "Item not found for editing.", variant: "destructive" });
    }
  };

  const handleEditItemSubmit = (values: ItemFormValues) => {
    if (!uiStore.editingItemId) {
      toast({ title: "Error", description: "Cannot update item, original not found.", variant: "destructive" });
      return;
    }
    const itemToEditOriginal = getItemById(uiStore.editingItemId);
    if (!itemToEditOriginal) {
      toast({ title: "Error", description: "Cannot update item, original item data missing.", variant: "destructive" });
      return;
    }
    const dataToStore: Partial<Omit<ItemFormValues, 'id' | 'lastUpdated'>> = {
        ...values,
        name: prepareValueForStorage(values.name)!,
        description: prepareOptionalValueForStorage(values.description),
        category: prepareValueForStorage(values.category)!,
        unit: prepareValueForStorage(values.unit)!,
        location: prepareOptionalValueForStorage(values.location),
        supplier: prepareOptionalValueForStorage(values.supplier),
    };

    const success = updateItemInStore(uiStore.editingItemId, dataToStore);
    if (success) {
      toast({
        title: "Item Updated",
        description: `Successfully updated "${values.name}".`,
      });
      uiStore.closeEditItemDialog();
    } else {
      toast({
        title: "Error Updating Item",
        description: inventoryError || "Failed to update item. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleBatchEditItemSubmit = (values: ItemBatchEditFormValues) => {
    if (selectedItemIds.length === 0) {
      toast({ title: "No Items Selected", description: "Please select items to edit.", variant: "destructive" });
      return;
    }

    const updatesToApply: BatchItemUpdatesType = {};
    if (values.updateCategory && values.category) updatesToApply.category = prepareValueForStorage(values.category);
    if (values.updateUnit && values.unit) updatesToApply.unit = prepareValueForStorage(values.unit);
    if (values.updateLocation && values.location) updatesToApply.location = prepareValueForStorage(values.location);
    if (values.updateSupplier && values.supplier) updatesToApply.supplier = prepareValueForStorage(values.supplier);
    if (values.updateReorderPoint && values.reorderPoint !== undefined) updatesToApply.reorderPoint = values.reorderPoint;

    if (Object.keys(updatesToApply).length === 0) {
      toast({ title: "No Changes Selected", description: "Please select fields to update and provide new values.", variant: "default" });
      return;
    }

    const success = batchUpdateItems(selectedItemIds, updatesToApply);
    if (success) {
      toast({ title: "Items Batch Updated", description: `${selectedItemIds.length} item(s) have been updated.` });
      uiStore.closeBatchEditItemDialog();
      batchEditItemForm.reset();
      setSelectedItemIds([]);
    } else {
      toast({ title: "Batch Update Error", description: inventoryError || "An error occurred during batch update.", variant: "destructive" });
    }
  };

  const handleOpenAddLocationDialogInternal = () => {
    addLocationForm.reset({ name: "", description: ""});
    uiStore.openAddLocationDialog();
  };

  const handleAddLocationSubmit = (values: LocationFormValues) => {
    const dataToStore: LocationFormValues = {
        name: prepareValueForStorage(values.name)!,
        description: prepareOptionalValueForStorage(values.description),
    };
    const newLocation = addLocationToStore(dataToStore);
    if (newLocation) {
      toast({ title: "Location Added", description: `"${values.name}" has been added.` });
      uiStore.closeAddLocationDialog();
    } else {
      toast({ title: "Error Adding Location", description: "Location name might already exist or is invalid.", variant: "destructive" });
    }
  };

  const handleDeleteLocationConfirmation = (locationId: string) => {
    setLocationToDeleteId(locationId);
    setIsDeleteLocationAlertDialogOpen(true);
  };

  const executeDeleteLocation = () => {
    if (locationAboutToBeDeleted) {
      const itemsInLocation = storeItems.filter(item => getDisplayValue(item.location) === getDisplayValue(locationAboutToBeDeleted.name));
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
      deleteLocationFromStore(locationAboutToBeDeleted.id);
      toast({ title: "Location Deleted", description: `"${getDisplayValue(locationAboutToBeDeleted.name)}" has been removed.` });
      setIsDeleteLocationAlertDialogOpen(false);
      setLocationToDeleteId(null);
    }
  };

  const handleOpenEditLocationDialogInternal = (locationId: string) => {
     const currentLoc = getLocationById(locationId);
     if (currentLoc) {
        uiStore.openEditLocationDialog(locationId);
     } else {
        toast({ title: "Error", description: "Location not found for editing.", variant: "destructive" });
     }
  };

  const handleEditLocationSubmit = (values: LocationFormValues) => {
    if (!locationToEdit || !uiStore.editingLocationId) {
        return;
    }
    const dataToStore: Partial<Omit<LocationFormValues, 'id'>> = {
        name: prepareValueForStorage(values.name)!,
        description: prepareOptionalValueForStorage(values.description),
    };
    updateLocationInStore(uiStore.editingLocationId, dataToStore);
    toast({ title: "Location Updated", description: `"${values.name}" has been updated.` });
    uiStore.closeEditLocationDialog();
  };

  const itemsForDisplay = React.useMemo(() => {
    if (!isClient) return [];
    return storeItems.map(item => ({
      ...item,
      name: getDisplayValue(item.name),
      description: getDisplayValue(item.description),
      category: getDisplayValue(item.category),
      unit: getDisplayValue(item.unit),
      location: getDisplayValue(item.location),
      supplier: getDisplayValue(item.supplier),
    }));
  }, [isClient, storeItems]);

  const locationsForDisplay = React.useMemo(() => {
    if(!isClient) return [];
    return storeLocations.map(loc => ({
        ...loc,
        name: getDisplayValue(loc.name),
        description: getDisplayValue(loc.description),
    }));
  }, [isClient, storeLocations]);


  const filteredAndSortedItems = React.useMemo(() => {
    let filtered = itemsForDisplay;
    if (searchTerm) {
      const lowerSearchTerm = searchTerm.toLowerCase();
      filtered = itemsForDisplay.filter(item =>
        item.name.toLowerCase().includes(lowerSearchTerm) ||
        (item.description && item.description.toLowerCase().includes(lowerSearchTerm)) ||
        item.category.toLowerCase().includes(lowerSearchTerm) ||
        (item.location && item.location.toLowerCase().includes(lowerSearchTerm)) ||
        (item.supplier && item.supplier.toLowerCase().includes(lowerSearchTerm))
      );
    }
    return filtered.sort((a, b) => a.name.localeCompare(b.name));
  }, [itemsForDisplay, searchTerm]);


  const totalItemPages = Math.ceil(filteredAndSortedItems.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentDisplayItems = filteredAndSortedItems.slice(startIndex, endIndex);

  const handlePreviousPage = () => {
    setCurrentPage((prev) => Math.max(prev - 1, 1));
    setSelectedItemIds([]);
  }
  const handleNextPage = () => {
    setCurrentPage((prev) => Math.min(prev + 1, totalItemPages));
    setSelectedItemIds([]);
  }

  const executeBatchDeleteItem = () => {
    const success = deleteMultipleItems(selectedItemIds);
    if(success) {
      toast({
        title: `${selectedItemIds.length} Item(s) Deleted`,
        description: "Selected items have been removed from inventory.",
      });
      setIsBatchDeleteItemDialogOpen(false);
      setSelectedItemIds([]);
    } else {
       toast({ title: "Batch Delete Error", description: inventoryError || "An error occurred during batch delete.", variant: "destructive" });
    }
  };

  const handleBatchDeleteLocation = () => {
     const locationsToDeleteDetails = selectedLocationIds.map(id => getLocationById(id)).filter(Boolean) as StorageLocation[];
     const locationsWithItems = locationsToDeleteDetails.filter(loc => itemsForDisplay.some(item => item.location === getDisplayValue(loc.name)));

    if (locationsWithItems.length > 0) {
        const locationNames = locationsWithItems.map(l => getDisplayValue(l.name)).join(', ');
        toast({
            title: "Cannot Delete Locations",
            description: `The following locations cannot be deleted as they still have items assigned: ${locationNames}. Please reassign items first.`,
            variant: "destructive",
            duration: 10000,
        });
        setIsBatchDeleteLocationDialogOpen(false);
        return;
    }
    deleteMultipleLocations(selectedLocationIds);
    toast({
      title: `${selectedLocationIds.length} Location(s) Deleted`,
      description: "Selected locations have been removed.",
    });
    setIsBatchDeleteLocationDialogOpen(false);
    setSelectedLocationIds([]);
  };

  const handleSelectAllLocations = (checked: boolean | 'indeterminate') => {
    if (checked === true) {
      setSelectedLocationIds(locationsForDisplay.map(loc => loc.id));
    } else {
      setSelectedLocationIds([]);
    }
  };

  const handleSelectLocation = (locationId: string, checked: boolean) => {
    if (checked) {
      setSelectedLocationIds([...selectedLocationIds, locationId]);
    } else {
      setSelectedLocationIds(selectedLocationIds.filter(id => id !== locationId));
    }
  };

  const handleExportDecryptedInventoryCSV = () => {
    if (itemsForDisplay.length === 0) {
      toast({ title: "No Data", description: "There is no inventory data to export.", variant: "destructive" });
      return;
    }
    const dataToExport = itemsForDisplay.map(item => ({
      Name: item.name, // Already decrypted for display
      Category: item.category,
      Quantity: item.quantity,
      Unit: item.unit,
      'Reorder Point': item.reorderPoint,
      Location: item.location || '',
      Supplier: item.supplier || '',
      Description: item.description || '',
      'Last Updated': safeFormatDate(item.lastUpdated),
    }));

    const now = new Date();
    const dateString = now.toISOString().split('T')[0];
    const timeString = now.toTimeString().split(' ')[0].replace(/:/g, '-');
    const filename = `inventory_decrypted_${dateString}_${timeString}.csv`;

    exportDataToCSV(dataToExport, filename);
    toast({ title: "Decrypted Inventory Exported", description: "Inventory data has been exported to CSV."});
  };

  const handleExportEncryptedInventoryJSON = () => {
    // Export storeItems which are in storage format (potentially encrypted)
    if (storeItems.length === 0) {
      toast({ title: "No Data", description: "There is no inventory data to encrypt and export.", variant: "destructive" });
      return;
    }
    try {
      // Serialize the raw storeItems (which are already in correct storage format)
      const dataToExport = storeItems.map(item => ({
        ...item,
        lastUpdated: item.lastUpdated.toISOString(), // Ensure date is stringified
      }));
      const jsonString = JSON.stringify(dataToExport, null, 2);
      
      // No need to call mockEncrypt here if data is already encrypted in store
      // But if the goal is to ensure it's *additionally* encrypted for export, then:
      // const finalStringToExport = getEncryptionStatus() === 'encrypted' ? jsonString : mockEncrypt(jsonString);
      // For now, let's assume we export the store's current state.
      // If local storage is encrypted, this will be encrypted. If not, it will be plain.
      // To *force* encryption for export regardless of current local storage state:
      const stringToExport = mockEncrypt(jsonString); // Force encryption for export

      const now = new Date();
      const dateString = now.toISOString().split('T')[0];
      const timeString = now.toTimeString().split(' ')[0].replace(/:/g, '-');
      const filename = `inventory_encrypted_${dateString}_${timeString}.json.enc`;

      downloadTextFile(stringToExport, filename, 'application/octet-stream');
      toast({ title: "Encrypted Inventory Exported", description: "Encrypted inventory data has been exported as a JSON file."});
    } catch (error) {
      console.error("Error during encrypted export:", error);
      toast({ title: "Encryption Error", description: "Could not encrypt and export data.", variant: "destructive"});
    }
  };


  const isSelectAllLocationsIndeterminate = selectedLocationIds.length > 0 && selectedLocationIds.length < locationsForDisplay.length;
  const isSelectAllLocationsChecked = selectedLocationIds.length === locationsForDisplay.length && locationsForDisplay.length > 0;

  let selectAllLocationsCheckedState: boolean | 'indeterminate' = false;
  if (isClient) {
    if (isSelectAllLocationsIndeterminate) {
      selectAllLocationsCheckedState = 'indeterminate';
    } else if (isSelectAllLocationsChecked) {
      selectAllLocationsCheckedState = true;
    }
  }

  if (isLoadingInventory && !isClient) { 
    return (
      <div className="flex flex-col gap-6 md:gap-8 w-full">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <Skeleton className="h-10 w-1/3 rounded-md" />
            <Skeleton className="h-10 w-24 rounded-md" />
        </div>
        <Card>
            <CardHeader><Skeleton className="h-6 w-1/4 rounded-md" /><Skeleton className="h-4 w-1/2 mt-2 rounded-md" /></CardHeader>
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
      </div>
    );
  }


  return (
    <fm.div
      className="flex flex-col gap-6 md:gap-8 w-full"
      variants={pageVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-bold">Inventory Management</h1>
         <div className="flex flex-wrap gap-2 w-full sm:w-auto">
             <Button onClick={handleOpenAddItemDialogInternal} className="w-full sm:w-auto">
              <PlusCircle className="mr-2 h-4 w-4" /> Add Item
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
            <CardTitle>Current Stock</CardTitle>
            <CardDescription>Overview of all items currently in your inventory.</CardDescription>
        </CardHeader>
        <CardContent>
            <div className="flex flex-col sm:flex-row items-center gap-4 mb-6">
              <div className="relative w-full sm:max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search items (name, desc, category, location, supplier)..."
                  value={searchTerm}
                  onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                  className="pl-10 w-full"
                  disabled={isLoadingInventory && isClient}
                />
              </div>
              <div className="flex flex-wrap gap-2 w-full sm:w-auto sm:ml-auto">
                  {selectedItemIds.length > 0 && isClient && (
                    <>
                      <Button variant="outline" onClick={uiStore.openBatchEditItemDialog} className="w-full xs:w-auto">
                        <Edit className="mr-2 h-4 w-4" /> Batch Edit ({selectedItemIds.length})
                      </Button>
                      <Button variant="destructive" onClick={() => setIsBatchDeleteItemDialogOpen(true)} className="w-full xs:w-auto">
                        <Trash2 className="mr-2 h-4 w-4" /> Delete ({selectedItemIds.length})
                      </Button>
                    </>
                  )}
                  <Button onClick={uiStore.openInventoryImportDialog} variant="outline" className="w-full xs:w-auto">
                    <Upload className="mr-2 h-4 w-4" /> Import Items
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" className="w-full xs:w-auto">
                        <FileDown className="mr-2 h-4 w-4" /> Export Options
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Export Inventory As</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onSelect={handleExportDecryptedInventoryCSV}>
                        <Unlock className="mr-2 h-4 w-4" /> Decrypted (CSV)
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={handleExportEncryptedInventoryJSON}>
                         <Lock className="mr-2 h-4 w-4" /> Encrypted (JSON)
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
              </div>
            </div>
            {inventoryError && <p className="text-destructive text-center mb-4">Error: {inventoryError}</p>}
            <InventoryItemsTable
              items={currentDisplayItems}
              isLoading={isLoadingInventory && isClient}
              selectedItems={selectedItemIds}
              onSelectedItemsChange={setSelectedItemIds}
              startIndex={startIndex}
              onEditItem={handleOpenEditItemDialogInternal}
            />
            {isClient && totalItemPages > 1 && !isLoadingInventory && (
                <div className="flex flex-col sm:flex-row items-center justify-between space-y-2 sm:space-y-0 pt-4">
                    <span className="text-sm text-muted-foreground mb-2 sm:mb-0">
                        Page {currentPage} of {totalItemPages} ({filteredAndSortedItems.length} item(s))
                    </span>
                    <div className="flex space-x-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handlePreviousPage}
                            disabled={currentPage === 1 || (isLoadingInventory && isClient)}
                        >
                            <ChevronLeft className="h-4 w-4 md:mr-1" /><span className="hidden md:inline">Previous</span>
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleNextPage}
                            disabled={currentPage === totalItemPages || (isLoadingInventory && isClient)}
                        >
                            <span className="hidden md:inline">Next</span><ChevronRight className="h-4 w-4 md:ml-1" />
                        </Button>
                    </div>
                </div>
            )}
             {!isClient && filteredAndSortedItems.length === 0 && storeItems.length > 0 && totalItemPages > 1 && ( // SSR Pagination Skeleton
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

       <Card>
            <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between space-y-2 sm:space-y-0 pb-2">
                 <div className="flex-grow">
                    <CardTitle>Storage Locations</CardTitle>
                    <CardDescription>Manage where your inventory items are stored.</CardDescription>
                 </div>
                 <div className="flex gap-2 w-full sm:w-auto pt-2 sm:pt-0">
                    {selectedLocationIds.length > 0 && isClient && (
                        <Button variant="destructive" size="sm" onClick={() => setIsBatchDeleteLocationDialogOpen(true)} className="w-full sm:w-auto">
                            <Trash2 className="mr-2 h-4 w-4" /> Delete ({selectedLocationIds.length}) Location(s)
                        </Button>
                    )}
                    <Button size="sm" className="w-full sm:w-auto" onClick={handleOpenAddLocationDialogInternal}>
                        <PlusCircle className="mr-2 h-4 w-4" /> Add Location
                    </Button>
                 </div>
            </CardHeader>
            <CardContent>
                 <Table>
                     <TableHeader>
                         <TableRow>
                            <TableHead padding="checkbox" className="w-[40px] sm:w-auto">
                                <Checkbox
                                    checked={selectAllLocationsCheckedState}
                                    onCheckedChange={handleSelectAllLocations}
                                    aria-label="Select all locations"
                                    disabled={!isClient || locationsForDisplay.length === 0 || (isLoadingInventory && isClient)}
                                />
                            </TableHead>
                            <TableHead className="w-[50px]">No.</TableHead>
                             <TableHead>Name</TableHead>
                             <TableHead className="hidden sm:table-cell">Description</TableHead>
                             <TableHead className="text-right"><span className="sr-only">Actions</span></TableHead>
                         </TableRow>
                     </TableHeader>
                     <TableBody>
                         {isLoadingInventory && isClient ? (
                            Array(3).fill(null).map((_,index) => (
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
                                <TableRow key={location.id} data-state={selectedLocationIds.includes(location.id) ? "selected" : undefined}>
                                    <TableCell padding="checkbox">
                                      <Checkbox
                                        checked={selectedLocationIds.includes(location.id)}
                                        onCheckedChange={(checked) => handleSelectLocation(location.id, Boolean(checked))}
                                        aria-label={`Select location ${location.name}`}
                                        disabled={!isClient}
                                      />
                                    </TableCell>
                                    <TableCell>{index + 1}</TableCell>
                                    <TableCell className="font-medium">{location.name}</TableCell>
                                    <TableCell className="hidden sm:table-cell">{location.description ?? '-'}</TableCell>
                                    <TableCell className="text-right">
                                         <DropdownMenu>
                                             <DropdownMenuTrigger asChild>
                                                <Button aria-haspopup="true" size="icon" variant="ghost">
                                                 <MoreHorizontal className="h-4 w-4" />
                                                 <span className="sr-only">Toggle location menu for {location.name}</span>
                                                </Button>
                                             </DropdownMenuTrigger>
                                             <DropdownMenuContent align="end">
                                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                 <DropdownMenuItem onClick={() => handleOpenEditLocationDialogInternal(location.id)}>
                                                    <FileEdit className="mr-2 h-4 w-4" />
                                                    Edit
                                                 </DropdownMenuItem>
                                                <DropdownMenuItem
                                                  onSelect={() => handleDeleteLocationConfirmation(location.id)}
                                                  className="text-destructive focus:text-destructive focus:bg-destructive/10"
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
                addCategory={addCategory}
                addUnit={addUnit}
                addSupplier={addSupplier}
                isEditing={false}
              />
              <DialogFooter className="pt-6">
                <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
                <Button type="submit" disabled={addItemForm.formState.isSubmitting || (isLoadingInventory && isClient)}>
                  {addItemForm.formState.isSubmitting || (isLoadingInventory && isClient) ? "Adding..." : "Add Item"}
                </Button>
              </DialogFooter>
            </form>
          </RHFFormProvider>
        </DialogContent>
      </Dialog>

      <Dialog open={uiStore.isEditItemDialogOpen} onOpenChange={(isOpen) => { if (!isOpen) { uiStore.closeEditItemDialog(); editItemForm.reset(defaultItemFormValues); }}}>
          <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Edit "{editItemForm.getValues().name || 'Item'}"</DialogTitle>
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
                              addCategory={addCategory}
                              addUnit={addUnit}
                              addSupplier={addSupplier}
                              isEditing={true}
                          />
                          <DialogFooter className="pt-6">
                              <DialogClose asChild>
                                  <Button type="button" variant="outline">Cancel</Button>
                              </DialogClose>
                              <Button type="submit" disabled={editItemForm.formState.isSubmitting || (isLoadingInventory && isClient)}>
                                  {editItemForm.formState.isSubmitting || (isLoadingInventory && isClient) ? "Saving..." : <><Save className="mr-2 h-4 w-4" /> Save Changes</>}
                              </Button>
                          </DialogFooter>
                      </form>
                  </RHFFormProvider>
              ) : (
                  <div className="py-10 text-center text-muted-foreground">Loading item details...</div>
              )}
          </DialogContent>
      </Dialog>

      <InventoryBatchEditDialog
        isOpen={uiStore.isBatchEditItemDialogOpen}
        onClose={() => { uiStore.closeBatchEditItemDialog(); batchEditItemForm.reset(); }}
        form={batchEditItemForm}
        onSubmit={handleBatchEditItemSubmit}
        selectedItemCount={selectedItemIds.length}
        inventoryLocations={locationsForDisplay}
      />

      <Dialog open={uiStore.isAddLocationDialogOpen} onOpenChange={(isOpen) => {if (!isOpen) { uiStore.closeAddLocationDialog(); addLocationForm.reset({name: "", description:""}); }}}>
          <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
              <DialogTitle>Add New Location</DialogTitle>
              <DialogDescription>
                  Enter the details for the new storage location.
              </DialogDescription>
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
                          <Input placeholder="Optional details" {...field} />
                        </FormControl>
                         <FormMessage className="sm:col-span-3 sm:col-start-2" />
                      </FormItem>
                    )}
                  />
                  <DialogFooter>
                    <DialogClose asChild>
                      <Button type="button" variant="outline">Cancel</Button>
                    </DialogClose>
                    <Button type="submit" disabled={addLocationForm.formState.isSubmitting}>
                      {addLocationForm.formState.isSubmitting ? "Adding..." : "Add Location"}
                    </Button>
                  </DialogFooter>
                </form>
              </RHFFormProvider>
          </DialogContent>
      </Dialog>

      <Dialog open={uiStore.isEditLocationDialogOpen} onOpenChange={(isOpen) => { if (!isOpen) { uiStore.closeEditLocationDialog(); editLocationForm.reset({name:"", description:""}); }}}>
          <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
              <DialogTitle>Edit Location</DialogTitle>
              <DialogDescription>
                  Update the details for "{getDisplayValue(locationToEdit?.name) || 'Location'}".
              </DialogDescription>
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
                              <Input {...field} />
                          </FormControl>
                           <FormMessage className="sm:col-span-3 sm:col-start-2" />
                          </FormItem>
                      )}
                      />
                      <DialogFooter>
                      <DialogClose asChild>
                          <Button type="button" variant="outline">Cancel</Button>
                      </DialogClose>
                      <Button type="submit" disabled={editLocationForm.formState.isSubmitting}>
                          {editLocationForm.formState.isSubmitting ? "Saving..." : "Save Changes"}
                      </Button>
                      </DialogFooter>
                  </form>
                  </RHFFormProvider>
              ) : (
                    <div className="py-10 text-center text-muted-foreground">Loading location details...</div>
              )}
          </DialogContent>
      </Dialog>

      {locationAboutToBeDeleted && (
          <AlertDialog open={isDeleteLocationAlertDialogOpen} onOpenChange={(isOpen) => {setIsDeleteLocationAlertDialogOpen(isOpen); if(!isOpen) setLocationToDeleteId(null);}}>
              <AlertDialogContent>
                  <AlertDialogHeader>
                  <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                      This action cannot be undone. Deleting "{getDisplayValue(locationAboutToBeDeleted.name)}" will remove it permanently.
                      Items currently assigned to this location will need to be updated.
                  </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                  <AlertDialogCancel onClick={() => {setIsDeleteLocationAlertDialogOpen(false); setLocationToDeleteId(null);}}>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={executeDeleteLocation} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                      Delete
                  </AlertDialogAction>
                  </AlertDialogFooter>
              </AlertDialogContent>
          </AlertDialog>
      )}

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
              <AlertDialogAction onClick={executeBatchDeleteItem} className="bg-destructive text-destructive-foreground hover:bg-destructive/90" disabled={isLoadingInventory && isClient}>
                  {(isLoadingInventory && isClient) ? "Deleting..." : "Delete Items"}
              </AlertDialogAction>
              </AlertDialogFooter>
          </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={isBatchDeleteLocationDialogOpen} onOpenChange={setIsBatchDeleteLocationDialogOpen}>
          <AlertDialogContent>
              <AlertDialogHeader>
              <AlertDialogTitle>Delete Selected Locations?</AlertDialogTitle>
              <AlertDialogDescription>
                  Are you sure you want to delete {selectedLocationIds.length} location(s)? This action cannot be undone.
                  Locations with items assigned cannot be deleted.
              </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleBatchDeleteLocation} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                  Delete Locations
              </AlertDialogAction>
              </AlertDialogFooter>
          </AlertDialogContent>
      </AlertDialog>

      <InventoryImportDialog
          isOpen={uiStore.isInventoryImportDialogOpen}
          onClose={() => { uiStore.closeInventoryImportDialog(); }}
      />

    </fm.div>
  );
}

