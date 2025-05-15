
'use client';

import * as React from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { ItemFormValues, LocationFormValues } from '@/lib/schemas'; 
import { locationFormSchema } from '@/lib/schemas'; 
import { zodResolver } from '@hookform/resolvers/zod'; 
import { useForm as useReactHookForm } from "react-hook-form"; 

import {
  Form, 
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from '@/components/ui/dialog';
import type { StorageLocation } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useInventoryStore, useSettingsStore } from '@/lib/store'; 
import { getDisplayValue, prepareValueForStorage, prepareOptionalValueForStorage } from '@/lib/utils';

interface ItemFormProps {
  form: UseFormReturn<ItemFormValues>;
  categories: string[]; // these are display-ready (decrypted)
  units: string[]; // display-ready
  locations: StorageLocation[]; // display-ready (name, description fields)
  isEditing?: boolean;
  addCategory: (category: string) => { success: boolean, message?: string };
  addUnit: (unit: string) => { success: boolean, message?: string };
  addSupplier: (supplier: string) => { success: boolean, message?: string }; // Added supplier
}

export function ItemForm({ 
  form, 
  categories: propCategories, 
  units: propUnits, 
  locations: propLocations, 
  isEditing = false, 
  addCategory: addCategoryProp, 
  addUnit: addUnitProp,
  addSupplier: addSupplierProp, // Added supplier
}: ItemFormProps) {
  const { toast } = useToast();
  const { addLocation: addLocationToStore } = useInventoryStore(); 
  
  // Use decrypted values from settings store for select options
  const storeCategories = useSettingsStore(state => state.categories.map(getDisplayValue));
  const storeUnits = useSettingsStore(state => state.units.map(getDisplayValue));
  const storeSuppliers = useSettingsStore(state => state.suppliers.map(getDisplayValue)); // Get suppliers
  const storeLocations = useInventoryStore(state => state.locations.map(loc => ({...loc, name: getDisplayValue(loc.name), description: getDisplayValue(loc.description) })));


  const [isAddCategoryDialogOpen, setIsAddCategoryDialogOpen] = React.useState(false);
  const [newCategoryName, setNewCategoryName] = React.useState('');
  const [categoryErrorMessage, setCategoryErrorMessage] = React.useState('');

  const [isAddUnitDialogOpen, setIsAddUnitDialogOpen] = React.useState(false);
  const [newUnitName, setNewUnitName] = React.useState('');
  const [unitErrorMessage, setUnitErrorMessage] = React.useState('');

  const [isAddLocationDialogOpen, setIsAddLocationDialogOpen] = React.useState(false);
  const [isAddSupplierDialogOpen, setIsAddSupplierDialogOpen] = React.useState(false); // For supplier
  const [newSupplierName, setNewSupplierName] = React.useState(''); // For supplier
  const [supplierErrorMessage, setSupplierErrorMessage] = React.useState(''); // For supplier
  
  const newLocationForm = useReactHookForm<LocationFormValues>({
    resolver: zodResolver(locationFormSchema),
    defaultValues: { name: "", description: "" },
  });


  const handleAddNewCategory = () => {
    if (!newCategoryName.trim()) {
      setCategoryErrorMessage("Category name cannot be empty.");
      return;
    }
    const result = addCategoryProp(newCategoryName.trim()); // This will save it encrypted if needed
    if (result.success) {
      form.setValue('category', newCategoryName.trim()); // Form value is plain text
      toast({ title: "Category Added", description: `"${newCategoryName.trim()}" has been added.` });
      setIsAddCategoryDialogOpen(false);
      setNewCategoryName('');
      setCategoryErrorMessage('');
    } else {
      setCategoryErrorMessage(result.message || 'Failed to add category.');
    }
  };

  const handleAddNewUnit = () => {
    if (!newUnitName.trim()) {
      setUnitErrorMessage("Unit name cannot be empty.");
      return;
    }
    const result = addUnitProp(newUnitName.trim());
    if (result.success) {
      form.setValue('unit', newUnitName.trim());
      toast({ title: "Unit Added", description: `"${newUnitName.trim()}" has been added.` });
      setIsAddUnitDialogOpen(false);
      setNewUnitName('');
      setUnitErrorMessage('');
    } else {
      setUnitErrorMessage(result.message || 'Failed to add unit.');
    }
  };

  const handleAddNewLocationSubmit = (values: LocationFormValues) => {
    try {
      // Location name and description for the store should be prepared for storage (encrypted if needed)
      const newLocation = addLocationToStore({ 
          name: prepareValueForStorage(values.name)!, 
          description: prepareOptionalValueForStorage(values.description) 
      });
      if (newLocation) {
        form.setValue('location', values.name); // Set plain text name in the form
        toast({ title: "Location Added", description: `"${values.name}" has been added.` });
        setIsAddLocationDialogOpen(false);
        newLocationForm.reset({ name: "", description: "" });
      } else {
         toast({ title: "Error", description: "Failed to add location (possibly a duplicate or invalid).", variant: "destructive" });
      }
    } catch (error: any) {
      toast({ title: "Error Adding Location", description: error.message || "An unexpected error occurred.", variant: "destructive"});
    }
  };

  const handleAddNewSupplier = () => {
    if (!newSupplierName.trim()) {
      setSupplierErrorMessage("Supplier name cannot be empty.");
      return;
    }
    const result = addSupplierProp(newSupplierName.trim());
    if (result.success) {
      form.setValue('supplier', newSupplierName.trim());
      toast({ title: "Supplier Added", description: `"${newSupplierName.trim()}" has been added.` });
      setIsAddSupplierDialogOpen(false);
      setNewSupplierName('');
      setSupplierErrorMessage('');
    } else {
      setSupplierErrorMessage(result.message || 'Failed to add supplier.');
    }
  };


  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 py-4 max-h-[60vh] overflow-y-auto pr-2 md:pr-3">
      <FormField
        control={form.control}
        name="name"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Item Name *</FormLabel>
            <FormControl>
              <Input placeholder="e.g., Blue Ballpoint Pens" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="category"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Category *</FormLabel>
            <Select 
              onValueChange={(value) => {
                if (value === "__ADD_NEW_CATEGORY__") {
                  setNewCategoryName('');
                  setCategoryErrorMessage('');
                  setIsAddCategoryDialogOpen(true);
                } else {
                  field.onChange(value);
                }
              }} 
              value={field.value || ""}
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
              </FormControl>
              <SelectContent position="popper">
                <SelectGroup>
                  {storeCategories.map((cat) => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                   {storeCategories.length === 0 && (
                     <SelectItem value="NO_CATEGORIES_PLACEHOLDER_ITEM_FORM" disabled>No categories available</SelectItem>
                   )}
                </SelectGroup>
                <SelectGroup>
                    <SelectItem value="__ADD_NEW_CATEGORY__" className="font-semibold text-primary">
                        + Add New Category
                    </SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="quantity"
        render={({ field }) => (
          <FormItem>
            <FormLabel>{isEditing ? 'Current Quantity' : 'Initial Quantity'} *</FormLabel>
            <FormControl>
              <Input type="number" min="0" placeholder="0" {...field} onChange={e => field.onChange(parseInt(e.target.value, 10) || 0)} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="unit"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Unit *</FormLabel>
            <Select 
              onValueChange={(value) => {
                if (value === "__ADD_NEW_UNIT__") {
                  setNewUnitName('');
                  setUnitErrorMessage('');
                  setIsAddUnitDialogOpen(true);
                } else {
                  field.onChange(value);
                }
              }} 
              value={field.value || ""}
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Select unit of measurement" />
                </SelectTrigger>
              </FormControl>
              <SelectContent position="popper">
                 <SelectGroup>
                  {storeUnits.map((unit) => (
                    <SelectItem key={unit} value={unit}>{unit}</SelectItem>
                  ))}
                  {storeUnits.length === 0 && (
                     <SelectItem value="NO_UNITS_PLACEHOLDER_ITEM_FORM" disabled>No units available</SelectItem>
                   )}
                </SelectGroup>
                 <SelectGroup>
                    <SelectItem value="__ADD_NEW_UNIT__" className="font-semibold text-primary">
                        + Add New Unit
                    </SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="reorderPoint"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Reorder Point</FormLabel>
            <FormControl>
              <Input type="number" min="0" placeholder="0" {...field} onChange={e => field.onChange(parseInt(e.target.value, 10) || 0)} />
            </FormControl>
            <FormDescription>
              Optional. Minimum quantity before reordering. Defaults to 0.
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="location"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Storage Location</FormLabel>
            <Select 
              onValueChange={(value) => {
                if (value === "__ADD_NEW_LOCATION__") {
                  newLocationForm.reset({ name: "", description: "" });
                  setIsAddLocationDialogOpen(true);
                } else {
                  field.onChange(value);
                }
              }} 
              value={field.value ?? ''} 
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Select a location (optional)" />
                </SelectTrigger>
              </FormControl>
              <SelectContent position="popper">
                <SelectGroup>
                  {storeLocations.map((loc) => (
                    <SelectItem key={loc.id} value={loc.name}>{loc.name}</SelectItem>
                  ))}
                   {storeLocations.length === 0 && (
                     <SelectItem value="NO_LOCATIONS_PLACEHOLDER_ITEM_FORM" disabled>No locations available</SelectItem>
                   )}
                </SelectGroup>
                <SelectGroup>
                    <SelectItem value="__ADD_NEW_LOCATION__" className="font-semibold text-primary">
                        + Add New Location
                    </SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="supplier"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Supplier</FormLabel>
             <Select 
              onValueChange={(value) => {
                if (value === "__ADD_NEW_SUPPLIER__") {
                  setNewSupplierName('');
                  setSupplierErrorMessage('');
                  setIsAddSupplierDialogOpen(true);
                } else {
                  field.onChange(value);
                }
              }} 
              value={field.value ?? ''}
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Select a supplier (optional)" />
                </SelectTrigger>
              </FormControl>
              <SelectContent position="popper">
                <SelectGroup>
                  {storeSuppliers.map((supplier) => (
                    <SelectItem key={supplier} value={supplier}>{supplier}</SelectItem>
                  ))}
                   {storeSuppliers.length === 0 && (
                     <SelectItem value="NO_SUPPLIERS_PLACEHOLDER_ITEM_FORM" disabled>No suppliers available</SelectItem>
                   )}
                </SelectGroup>
                <SelectGroup>
                    <SelectItem value="__ADD_NEW_SUPPLIER__" className="font-semibold text-primary">
                        + Add New Supplier
                    </SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="description"
        render={({ field }) => (
          <FormItem className="md:col-span-2">
            <FormLabel>Description</FormLabel>
            <FormControl>
              <Textarea
                placeholder="Add any relevant details (optional)"
                className="resize-y"
                {...field}
                value={field.value ?? ''}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <Dialog open={isAddCategoryDialogOpen} onOpenChange={setIsAddCategoryDialogOpen}>
          <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                  <DialogTitle>Add New Category</DialogTitle>
                  <DialogDescription>Enter the name for the new category.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                  <Input 
                    id="new-category-name" 
                    value={newCategoryName} 
                    onChange={(e) => {setNewCategoryName(e.target.value); setCategoryErrorMessage('');}} 
                    placeholder="e.g., Lab Equipment" 
                  />
                   {categoryErrorMessage && <p className="text-sm text-destructive">{categoryErrorMessage}</p>}
              </div>
              <DialogFooter>
                  <DialogClose asChild>
                    <Button type="button" variant="outline" onClick={() => {setIsAddCategoryDialogOpen(false); setCategoryErrorMessage(''); setNewCategoryName('');}}>Cancel</Button>
                  </DialogClose>
                  <Button type="button" onClick={handleAddNewCategory}>Add Category</Button>
              </DialogFooter>
          </DialogContent>
      </Dialog>

      <Dialog open={isAddUnitDialogOpen} onOpenChange={setIsAddUnitDialogOpen}>
          <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                  <DialogTitle>Add New Unit</DialogTitle>
                  <DialogDescription>Enter the name for the new unit of measurement.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                  <Input 
                    id="new-unit-name" 
                    value={newUnitName} 
                    onChange={(e) => {setNewUnitName(e.target.value); setUnitErrorMessage('');}} 
                    placeholder="e.g., Pieces, Box, Kilograms" 
                  />
                  {unitErrorMessage && <p className="text-sm text-destructive">{unitErrorMessage}</p>}
              </div>
              <DialogFooter>
                  <DialogClose asChild>
                    <Button type="button" variant="outline" onClick={() => {setIsAddUnitDialogOpen(false); setUnitErrorMessage(''); setNewUnitName('');}}>Cancel</Button>
                  </DialogClose>
                  <Button type="button" onClick={handleAddNewUnit}>Add Unit</Button>
              </DialogFooter>
          </DialogContent>
      </Dialog>

      <Dialog open={isAddSupplierDialogOpen} onOpenChange={setIsAddSupplierDialogOpen}>
          <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                  <DialogTitle>Add New Supplier</DialogTitle>
                  <DialogDescription>Enter the name for the new supplier.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                  <Input 
                    id="new-supplier-name" 
                    value={newSupplierName} 
                    onChange={(e) => {setNewSupplierName(e.target.value); setSupplierErrorMessage('');}} 
                    placeholder="e.g., School Supplies Inc." 
                  />
                   {supplierErrorMessage && <p className="text-sm text-destructive">{supplierErrorMessage}</p>}
              </div>
              <DialogFooter>
                  <DialogClose asChild>
                    <Button type="button" variant="outline" onClick={() => {setIsAddSupplierDialogOpen(false); setSupplierErrorMessage(''); setNewSupplierName('');}}>Cancel</Button>
                  </DialogClose>
                  <Button type="button" onClick={handleAddNewSupplier}>Add Supplier</Button>
              </DialogFooter>
          </DialogContent>
      </Dialog>

      <Dialog open={isAddLocationDialogOpen} onOpenChange={setIsAddLocationDialogOpen}>
          <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                  <DialogTitle>Add New Storage Location</DialogTitle>
                  <DialogDescription>Enter the details for the new storage location.</DialogDescription>
              </DialogHeader>
              <Form {...newLocationForm}>
                <form onSubmit={newLocationForm.handleSubmit(handleAddNewLocationSubmit)} className="space-y-4 py-4">
                  <FormField
                    control={newLocationForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem className="grid grid-cols-1 sm:grid-cols-4 items-center gap-x-4 gap-y-2">
                        <FormLabel className="sm:text-right">Name *</FormLabel>
                        <FormControl className="sm:col-span-3">
                          <Input placeholder="e.g., Main Store - Shelf A1" {...field} />
                        </FormControl>
                        <FormMessage className="sm:col-span-4 sm:text-right" />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={newLocationForm.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem className="grid grid-cols-1 sm:grid-cols-4 items-center gap-x-4 gap-y-2">
                        <FormLabel className="sm:text-right">Description</FormLabel>
                        <FormControl className="sm:col-span-3">
                          <Input placeholder="Optional details" {...field} />
                        </FormControl>
                         <FormMessage className="sm:col-span-4 sm:text-right" />
                      </FormItem>
                    )}
                  />
                  <DialogFooter>
                      <DialogClose asChild>
                          <Button type="button" variant="outline" onClick={() => { setIsAddLocationDialogOpen(false); newLocationForm.reset(); }}>Cancel</Button>
                      </DialogClose>
                      <Button type="submit" disabled={newLocationForm.formState.isSubmitting}>
                        {newLocationForm.formState.isSubmitting ? "Adding..." : "Add Location"}
                      </Button>
                  </DialogFooter>
                </form>
              </Form>
          </DialogContent>
      </Dialog>
    </div>
  );
}

