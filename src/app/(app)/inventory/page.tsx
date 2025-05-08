'use client';

import * as React from 'react';
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MoreHorizontal, PlusCircle, FileEdit, Trash2, ChevronLeft, ChevronRight, Save } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger,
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
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import InventoryItemsTable from '@/components/inventory-items-table';
import { ItemForm } from '@/components/item-form';
import { itemFormSchema, type ItemFormValues, locationFormSchema, type LocationFormValues } from '@/lib/schemas';
import { useInventoryStore, useSettingsStore } from '@/lib/store';
import { useToast } from '@/hooks/use-toast';
import type { Item, StorageLocation } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from "@/components/ui/checkbox";


const ITEMS_PER_PAGE = 10;

export default function InventoryPage() {
  const { toast } = useToast();
  const { items, locations, addItem, updateItem, deleteItem, deleteMultipleItems, addLocation, deleteLocation, updateLocation, getLocationById, getItemById, deleteMultipleLocations } = useInventoryStore();
 const { categories, units, addCategory, addUnit } = useSettingsStore();

  const [currentPage, setCurrentPage] = React.useState(1);
  const [isClient, setIsClient] = React.useState(false);

  // Local state for dialogs and alerts
  const [isAddItemDialogOpen, setIsAddItemDialogOpen] = React.useState(false);
  const [isEditItemDialogOpen, setIsEditItemDialogOpen] = React.useState(false);
  const [editingItemId, setEditingItemId] = React.useState<string | null>(null);
  
  const [isAddLocationDialogOpen, setIsAddLocationDialogOpen] = React.useState(false);
  const [isEditLocationDialogOpen, setIsEditLocationDialogOpen] = React.useState(false);
  const [editingLocationId, setEditingLocationId] = React.useState<string | null>(null);
  
  const [isDeleteLocationAlertDialogOpen, setIsDeleteLocationAlertDialogOpen] = React.useState(false);
  const [locationToDeleteId, setLocationToDeleteId] = React.useState<string | null>(null);

  // State for batch delete
  const [selectedItemIds, setSelectedItemIds] = React.useState<string[]>([]);
  const [selectedLocationIds, setSelectedLocationIds] = React.useState<string[]>([]);
  const [isBatchDeleteItemDialogOpen, setIsBatchDeleteItemDialogOpen] = React.useState(false);
  const [isBatchDeleteLocationDialogOpen, setIsBatchDeleteLocationDialogOpen] = React.useState(false);


  React.useEffect(() => {
    setIsClient(true);
  }, []);

  const addItemForm = useForm<ItemFormValues>({
    resolver: zodResolver(itemFormSchema),
    defaultValues: {
      name: "",
      description: "",
      category: "",
      quantity: 0,
      unit: "",
      reorderPoint: 10,
      location: "",
      supplier: "",
    },
  });

  const editItemForm = useForm<ItemFormValues>({
    resolver: zodResolver(itemFormSchema),
  });

  const addLocationForm = useForm<LocationFormValues>({
    resolver: zodResolver(locationFormSchema),
    defaultValues: { name: "", description: "" },
  });

  const editLocationForm = useForm<LocationFormValues>({
    resolver: zodResolver(locationFormSchema),
  });

  const itemToEdit = editingItemId ? getItemById(editingItemId) : null;
  const locationToEdit = editingLocationId ? getLocationById(editingLocationId) : null;
  const locationAboutToBeDeleted = locationToDeleteId ? getLocationById(locationToDeleteId) : null;

  React.useEffect(() => {
    if (itemToEdit && isEditItemDialogOpen) {
      editItemForm.reset({
        name: itemToEdit.name,
        description: itemToEdit.description || "",
        category: itemToEdit.category,
        quantity: itemToEdit.quantity,
        unit: itemToEdit.unit,
        reorderPoint: itemToEdit.reorderPoint,
        location: itemToEdit.location || "",
        supplier: itemToEdit.supplier || "",
      });
    }
  }, [itemToEdit, isEditItemDialogOpen, editItemForm]);

  React.useEffect(() => {
    if (locationToEdit && isEditLocationDialogOpen) {
        editLocationForm.reset({
            name: locationToEdit.name,
            description: locationToEdit.description || "",
        });
    }
  }, [locationToEdit, isEditLocationDialogOpen, editLocationForm]);

  const handleOpenAddItemDialog = () => {
    addItemForm.reset({
        name: "", description: "", category: "", quantity: 0, unit: "",
        reorderPoint: 10, location: "", supplier: ""
    });
    setIsAddItemDialogOpen(true);
  };

  const handleAddItemSubmit = (values: ItemFormValues) => {
    try {
      addItem(values);
      toast({
        title: "Item Added",
        description: `Successfully added "${values.name}" to inventory.`,
      });
      setIsAddItemDialogOpen(false);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add item. Please try again.",
        variant: "destructive",
      });
      console.error("Failed to add item:", error);
    }
  };
  
  const handleOpenEditItemDialog = (itemId: string) => {
    setEditingItemId(itemId);
    const currentItem = getItemById(itemId);
    if (currentItem) {
      editItemForm.reset(currentItem); // This now resets the entire form state for the edit dialog
    }
    setIsEditItemDialogOpen(true);
  };

  const handleEditItemSubmit = (values: ItemFormValues) => {
    if (!itemToEdit) {
      toast({ title: "Error", description: "Cannot update item, original not found.", variant: "destructive" });
      return;
    }
    try {
      updateItem({ // Pass the id from itemToEdit along with new values
        ...itemToEdit, // Keep existing properties like ID
        ...values, // Apply new values from the form
      });
      toast({
        title: "Item Updated",
        description: `Successfully updated "${values.name}".`,
      });
      setIsEditItemDialogOpen(false);
      setEditingItemId(null);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update item. Please try again.",
        variant: "destructive",
      });
      console.error("Failed to update item:", error);
    }
  };

  const handleOpenAddLocationDialog = () => {
    addLocationForm.reset({ name: "", description: ""});
    setIsAddLocationDialogOpen(true);
  };

  const handleAddLocationSubmit = (values: LocationFormValues) => {
    addLocation({ name: values.name, description: values.description });
    toast({ title: "Location Added", description: `"${values.name}" has been added.` });
    setIsAddLocationDialogOpen(false);
  };

  const handleDeleteLocationConfirmation = (locationId: string) => {
    setLocationToDeleteId(locationId);
    setIsDeleteLocationAlertDialogOpen(true);
  };

  const executeDeleteLocation = () => {
    if (locationAboutToBeDeleted) {
      deleteLocation(locationAboutToBeDeleted.id);
      toast({ title: "Location Deleted", description: `"${locationAboutToBeDeleted.name}" has been removed.` });
      setIsDeleteLocationAlertDialogOpen(false);
      setLocationToDeleteId(null);
    }
  };

  const handleOpenEditLocationDialog = (locationId: string) => {
     const currentLoc = getLocationById(locationId);
     if (currentLoc) {
        editLocationForm.reset(currentLoc); // Reset the form with current location data
     }
     setEditingLocationId(locationId);
     setIsEditLocationDialogOpen(true);
  };

  const handleEditLocationSubmit = (values: LocationFormValues) => {
    if (!locationToEdit) return; // Should not happen if dialog is open for editing
    updateLocation({ ...locationToEdit, name: values.name, description: values.description });
    toast({ title: "Location Updated", description: `"${values.name}" has been updated.` });
    setIsEditLocationDialogOpen(false);
    setEditingLocationId(null);
  };

  const totalItemPages = Math.ceil(items.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentItems = items.slice(startIndex, endIndex);

  const handlePreviousPage = () => {
    setCurrentPage((prev) => Math.max(prev - 1, 1));
    setSelectedItemIds([]); 
  }
  const handleNextPage = () => {
    setCurrentPage((prev) => Math.min(prev + 1, totalItemPages));
    setSelectedItemIds([]); 
  }

  const executeBatchDeleteItem = () => {
    deleteMultipleItems(selectedItemIds);
    toast({
      title: `${selectedItemIds.length} Item(s) Deleted`,
      description: "Selected items have been removed from inventory.",
    });
    setIsBatchDeleteItemDialogOpen(false);
    setSelectedItemIds([]);
  };

  const handleBatchDeleteLocation = () => {
    deleteMultipleLocations(selectedLocationIds);
    toast({
      title: `${selectedLocationIds.length} Location(s) Deleted`,
      description: "Selected locations have been removed.",
    });
    setIsBatchDeleteLocationDialogOpen(false);
    setSelectedLocationIds([]);
  };

  const handleSelectAllLocations = (checked: boolean) => {
    if (checked) {
      setSelectedLocationIds(locations.map(loc => loc.id));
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

  const isSelectAllLocationsIndeterminate = selectedLocationIds.length > 0 && selectedLocationIds.length < locations.length;
  const isSelectAllLocationsChecked = selectedLocationIds.length === locations.length && locations.length > 0;
  
  let selectAllLocationsCheckedState: boolean | 'indeterminate' = false;
  if (isSelectAllLocationsIndeterminate) {
    selectAllLocationsCheckedState = 'indeterminate';
  } else if (isSelectAllLocationsChecked) {
    selectAllLocationsCheckedState = true;
  }


  return (
    <>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <h1 className="text-3xl font-bold">Inventory</h1>
        <div className="flex gap-2">
          {selectedItemIds.length > 0 && (
            <Button variant="destructive" onClick={() => setIsBatchDeleteItemDialogOpen(true)}>
              <Trash2 className="mr-2 h-4 w-4" /> Delete ({selectedItemIds.length})
            </Button>
          )}
          <Dialog open={isAddItemDialogOpen} onOpenChange={setIsAddItemDialogOpen}>
              <DialogTrigger asChild>
                  <Button onClick={handleOpenAddItemDialog}>
                      <PlusCircle className="mr-2 h-4 w-4" /> Add Item
                  </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-2xl">
                  <DialogHeader>
                      <DialogTitle>Add New Inventory Item</DialogTitle>
                      <DialogDescription>Fill in the details for the new inventory item.</DialogDescription>
                  </DialogHeader>
                  <Form {...addItemForm}>
                      <form onSubmit={addItemForm.handleSubmit(handleAddItemSubmit)} className="space-y-0">
                          <ItemForm
                              form={addItemForm}
                              categories={categories}
                              units={units}
                              locations={locations}
                              addCategory={addCategory}
                              addUnit={addUnit}
                              isEditing={false}
                          />
                          <DialogFooter className="pt-6">
                              <DialogClose asChild>
                                  <Button type="button" variant="outline">Cancel</Button>
                              </DialogClose>
                              <Button type="submit" disabled={addItemForm.formState.isSubmitting}>
                                  {addItemForm.formState.isSubmitting ? "Adding..." : "Add Item"}
                              </Button>
                          </DialogFooter>
                      </form>
                  </Form>
              </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card className="mb-6 md:mb-8">
        <CardHeader>
            <CardTitle>Current Stock</CardTitle>
            <CardDescription>List of all items currently in stock.</CardDescription>
        </CardHeader>
        <CardContent>
            <InventoryItemsTable 
              items={currentItems} 
              onEditItem={handleOpenEditItemDialog} 
              selectedItems={selectedItemIds}
              onSelectedItemsChange={setSelectedItemIds}
            />
            {isClient ? (
                totalItemPages > 1 && (
                    <div className="flex flex-col sm:flex-row items-center justify-between space-y-2 sm:space-y-0 pt-4">
                        <span className="text-sm text-muted-foreground mb-2 sm:mb-0">
                            Page {currentPage} of {totalItemPages}
                        </span>
                        <div className="flex space-x-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handlePreviousPage}
                                disabled={currentPage === 1}
                            >
                                <ChevronLeft className="h-4 w-4 md:mr-1" />
                                <span className="hidden md:inline">Previous</span>
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleNextPage}
                                disabled={currentPage === totalItemPages}
                            >
                                <span className="hidden md:inline">Next</span>
                                <ChevronRight className="h-4 w-4 md:ml-1" />
                            </Button>
                        </div>
                    </div>
                )
            ) : (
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

       <Card className="mb-6 md:mb-8">
            <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between space-y-2 sm:space-y-0 pb-2">
                 <div>
                    <CardTitle>Storage Locations</CardTitle>
                    <CardDescription>Manage where items are stored.</CardDescription>
                 </div>
                 <div className="flex gap-2 w-full sm:w-auto">
                    {selectedLocationIds.length > 0 && (
                        <Button variant="destructive" size="sm" onClick={() => setIsBatchDeleteLocationDialogOpen(true)} className="w-full sm:w-auto">
                            <Trash2 className="mr-2 h-4 w-4" /> Delete ({selectedLocationIds.length})
                        </Button>
                    )}
                    <Dialog open={isAddLocationDialogOpen} onOpenChange={setIsAddLocationDialogOpen}>
                        <DialogTrigger asChild>
                            <Button size="sm" className="w-full sm:w-auto" onClick={handleOpenAddLocationDialog}>
                                <PlusCircle className="mr-2 h-4 w-4" /> Add Location
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[425px]">
                            <DialogHeader>
                            <DialogTitle>Add New Location</DialogTitle>
                            <DialogDescription>
                                Enter the details for the new storage location.
                            </DialogDescription>
                            </DialogHeader>
                            <Form {...addLocationForm}>
                              <form onSubmit={addLocationForm.handleSubmit(handleAddLocationSubmit)} className="space-y-4 py-4">
                                <FormField
                                  control={addLocationForm.control}
                                  name="name"
                                  render={({ field }) => (
                                    <FormItem className="grid grid-cols-4 items-center gap-4">
                                      <FormLabel className="text-right">Name *</FormLabel>
                                      <FormControl className="col-span-3">
                                        <Input placeholder="e.g., Science Lab - Cabinet 1" {...field} />
                                      </FormControl>
                                      <FormMessage className="col-span-4 text-right" />
                                    </FormItem>
                                  )}
                                />
                                <FormField
                                  control={addLocationForm.control}
                                  name="description"
                                  render={({ field }) => (
                                    <FormItem className="grid grid-cols-4 items-center gap-4">
                                      <FormLabel className="text-right">Description</FormLabel>
                                      <FormControl className="col-span-3">
                                        <Input placeholder="Optional details" {...field} />
                                      </FormControl>
                                      <FormMessage className="col-span-4 text-right" />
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
                            </Form>
                        </DialogContent>
                    </Dialog>
                 </div>
            </CardHeader>
            <CardContent>
                 <Table>
                     <TableHeader>
                         <TableRow>
                            <TableHead padding="checkbox" className="w-[40px]">
                                <Checkbox
                                    checked={selectAllLocationsCheckedState}
                                    onCheckedChange={(checked) => handleSelectAllLocations(Boolean(checked))}
                                    aria-label="Select all locations"
                                />
                            </TableHead>
                             <TableHead>Name</TableHead>
                             <TableHead className="hidden sm:table-cell">Description</TableHead>
                             <TableHead className="text-right"><span className="sr-only">Actions</span></TableHead>
                         </TableRow>
                     </TableHeader>
                     <TableBody>
                         {locations.length > 0 ? (
                            locations.map((location) => (
                                <TableRow key={location.id} data-state={selectedLocationIds.includes(location.id) ? "selected" : ""}>
                                    <TableCell padding="checkbox">
                                      <Checkbox
                                        checked={selectedLocationIds.includes(location.id)}
                                        onCheckedChange={(checked) => handleSelectLocation(location.id, Boolean(checked))}
                                        aria-label={`Select location ${location.name}`}
                                      />
                                    </TableCell>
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
                                                 <DropdownMenuItem onClick={() => handleOpenEditLocationDialog(location.id)}>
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
                                 <TableCell colSpan={4} className="h-24 text-center">
                                    No storage locations defined. Add one to get started.
                                 </TableCell>
                            </TableRow>
                         )}
                     </TableBody>
                 </Table>
            </CardContent>
       </Card>

        <Dialog open={isEditItemDialogOpen} onOpenChange={(isOpen) => { setIsEditItemDialogOpen(isOpen); if (!isOpen) setEditingItemId(null); }}>
            <DialogContent className="sm:max-w-2xl">
                 <DialogHeader>
                    <DialogTitle>Edit "{itemToEdit?.name}"</DialogTitle>
                    <DialogDescription>Modify the details for this inventory item.</DialogDescription>
                </DialogHeader>
                <Form {...editItemForm}>
                    <form onSubmit={editItemForm.handleSubmit(handleEditItemSubmit)} className="space-y-0">
                        <ItemForm
                            form={editItemForm}
                            categories={categories}
                            units={units}
                            locations={locations}
                            addCategory={addCategory}
                            addUnit={addUnit}
                            isEditing={true}
                        />
                        <DialogFooter className="pt-6">
                             <DialogClose asChild>
                                <Button type="button" variant="outline">Cancel</Button>
                            </DialogClose>
                            <Button type="submit" disabled={editItemForm.formState.isSubmitting}>
                                {editItemForm.formState.isSubmitting ? "Saving..." : <><Save className="mr-2 h-4 w-4" /> Save Changes</>}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>

        <Dialog open={isEditLocationDialogOpen} onOpenChange={(isOpen) => { setIsEditLocationDialogOpen(isOpen); if (!isOpen) setEditingLocationId(null);}}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                <DialogTitle>Edit Location</DialogTitle>
                <DialogDescription>
                    Update the details for "{locationToEdit?.name}".
                </DialogDescription>
                </DialogHeader>
                <Form {...editLocationForm}>
                  <form onSubmit={editLocationForm.handleSubmit(handleEditLocationSubmit)} className="space-y-4 py-4">
                    <FormField
                      control={editLocationForm.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem className="grid grid-cols-4 items-center gap-4">
                          <FormLabel className="text-right">Name *</FormLabel>
                          <FormControl className="col-span-3">
                            <Input {...field} />
                          </FormControl>
                          <FormMessage className="col-span-4 text-right" />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={editLocationForm.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem className="grid grid-cols-4 items-center gap-4">
                          <FormLabel className="text-right">Description</FormLabel>
                          <FormControl className="col-span-3">
                            <Input {...field} />
                          </FormControl>
                          <FormMessage className="col-span-4 text-right" />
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
                </Form>
            </DialogContent>
        </Dialog>

        {locationAboutToBeDeleted && (
           <AlertDialog open={isDeleteLocationAlertDialogOpen} onOpenChange={(isOpen) => {setIsDeleteLocationAlertDialogOpen(isOpen); if(!isOpen) setLocationToDeleteId(null);}}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action cannot be undone. Deleting "{locationAboutToBeDeleted.name}" will remove it permanently.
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
                <AlertDialogAction onClick={executeBatchDeleteItem} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                    Delete Items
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
                    Items assigned to these locations will need to be updated.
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

    </>
  );
}
