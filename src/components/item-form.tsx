
'use client';

import * as React from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { ItemFormValues, LocationFormValues, SimpleNameFormValues, CategoryFormValues, UnitFormValues, SupplierFormValues } from '@/lib/schemas'; 
import { locationFormSchema, categoryFormSchema, unitFormSchema, supplierFormSchema } from '@/lib/schemas'; 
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
  RHFFormProvider,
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
import type { StorageLocation, Category, Unit, Supplier } from '@/lib/types'; // Using Prisma types now
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useInventoryStore, useSettingsStore } from '@/lib/store'; 
import { getDisplayValue } from '@/lib/utils';

interface ItemFormProps {
  form: UseFormReturn<ItemFormValues>;
  categories: Category[]; // Now expects array of Category objects
  units: Unit[];         // Now expects array of Unit objects
  locations: StorageLocation[]; 
  suppliers: Supplier[];   // Now expects array of Supplier objects
  isEditing?: boolean;
  // addCategory, addUnit, addSupplier will now interact with useSettingsStore directly or via API calls
}

export function ItemForm({ 
  form, 
  categories: propCategories, 
  units: propUnits, 
  locations: propLocations, 
  suppliers: propSuppliers,
  isEditing = false, 
}: ItemFormProps) {
  const { toast } = useToast();
  const { addLocation: addLocationToStore, isLoading: isLoadingInventory } = useInventoryStore(); 
  const { 
    addCategory: addCategoryToStore, 
    addUnit: addUnitToStore, 
    addSupplier: addSupplierToStore,
    isLoading: isLoadingSettings 
  } = useSettingsStore();

  const [isAddCategoryDialogOpen, setIsAddCategoryDialogOpen] = React.useState(false);
  const newCategoryForm = useReactHookForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema), defaultValues: { name: "" }
  });

  const [isAddUnitDialogOpen, setIsAddUnitDialogOpen] = React.useState(false);
  const newUnitForm = useReactHookForm<UnitFormValues>({
    resolver: zodResolver(unitFormSchema), defaultValues: { name: "" }
  });
  
  const [isAddLocationDialogOpen, setIsAddLocationDialogOpen] = React.useState(false);
  const newLocationForm = useReactHookForm<LocationFormValues>({
    resolver: zodResolver(locationFormSchema), defaultValues: { name: "", description: "" },
  });

  const [isAddSupplierDialogOpen, setIsAddSupplierDialogOpen] = React.useState(false);
  const newSupplierForm = useReactHookForm<SupplierFormValues>({
    resolver: zodResolver(supplierFormSchema), defaultValues: { name: "" }
  });

  const handleAddNewCategorySubmit = async (values: CategoryFormValues) => {
    const newCategory = await addCategoryToStore(values);
    if (newCategory) {
      form.setValue('categoryId', newCategory.id);
      toast({ title: "Category Added", description: `"${getDisplayValue(newCategory.name)}" has been added.` });
      setIsAddCategoryDialogOpen(false);
      newCategoryForm.reset();
    } else {
      newCategoryForm.setError("name", {type: "manual", message: useSettingsStore.getState().error || "Failed to add category."});
    }
  };

  const handleAddNewUnitSubmit = async (values: UnitFormValues) => {
    const newUnit = await addUnitToStore(values);
    if (newUnit) {
      form.setValue('unitId', newUnit.id);
      toast({ title: "Unit Added", description: `"${getDisplayValue(newUnit.name)}" has been added.` });
      setIsAddUnitDialogOpen(false);
      newUnitForm.reset();
    } else {
      newUnitForm.setError("name", {type: "manual", message: useSettingsStore.getState().error || 'Failed to add unit.'});
    }
  };
  
  const handleAddNewLocationSubmit = async (values: LocationFormValues) => {
    const newLocation = await addLocationToStore(values);
    if (newLocation) {
      form.setValue('locationId', newLocation.id);
      form.setValue('location', getDisplayValue(newLocation.name)); // Update display name for form
      toast({ title: "Location Added", description: `"${getDisplayValue(newLocation.name)}" has been added.` });
      setIsAddLocationDialogOpen(false);
      newLocationForm.reset();
    } else {
       newLocationForm.setError("name", {type: "manual", message: useInventoryStore.getState().error || "Failed to add location."});
    }
  };

  const handleAddNewSupplierSubmit = async (values: SupplierFormValues) => {
    const newSupplier = await addSupplierToStore(values);
    if (newSupplier) {
      form.setValue('supplierId', newSupplier.id);
      toast({ title: "Supplier Added", description: `"${getDisplayValue(newSupplier.name)}" has been added.` });
      setIsAddSupplierDialogOpen(false);
      newSupplierForm.reset();
    } else {
      newSupplierForm.setError("name", {type: "manual", message: useSettingsStore.getState().error || 'Failed to add supplier.'});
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
        name="categoryId"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Category *</FormLabel>
            <Select 
              onValueChange={(value) => {
                if (value === "__ADD_NEW_CATEGORY__") {
                  newCategoryForm.reset({ name: "" });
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
                  {propCategories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>{getDisplayValue(cat.name)}</SelectItem>
                  ))}
                   {propCategories.length === 0 && (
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
        name="unitId"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Unit *</FormLabel>
            <Select 
              onValueChange={(value) => {
                if (value === "__ADD_NEW_UNIT__") {
                  newUnitForm.reset({ name: "" });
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
                  {propUnits.map((unit) => (
                    <SelectItem key={unit.id} value={unit.id}>{getDisplayValue(unit.name)}</SelectItem>
                  ))}
                  {propUnits.length === 0 && (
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
        name="locationId" // Changed to locationId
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
                  {propLocations.map((loc) => (
                    <SelectItem key={loc.id} value={loc.id}>{getDisplayValue(loc.name)}</SelectItem>
                  ))}
                   {propLocations.length === 0 && (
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
        name="supplierId" // Changed to supplierId
        render={({ field }) => (
          <FormItem>
            <FormLabel>Supplier</FormLabel>
             <Select 
              onValueChange={(value) => {
                if (value === "__ADD_NEW_SUPPLIER__") {
                  newSupplierForm.reset({name: ""});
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
                  {propSuppliers.map((supplier) => (
                    <SelectItem key={supplier.id} value={supplier.id}>{getDisplayValue(supplier.name)}</SelectItem>
                  ))}
                   {propSuppliers.length === 0 && (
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

      {/* Dialogs for adding new entities */}
      <Dialog open={isAddCategoryDialogOpen} onOpenChange={setIsAddCategoryDialogOpen}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader><DialogTitle>Add New Category</DialogTitle><DialogDescription>Enter the name for the new category.</DialogDescription></DialogHeader>
            <RHFFormProvider {...newCategoryForm}><form onSubmit={newCategoryForm.handleSubmit(handleAddNewCategorySubmit)} className="grid gap-4 py-4">
                <FormField control={newCategoryForm.control} name="name" render={({ field }) => (<FormItem><FormLabel htmlFor="new-category-name">Category Name</FormLabel><FormControl><Input id="new-category-name" placeholder="e.g., Lab Equipment" {...field} /></FormControl><FormMessage /></FormItem>)} />
                <DialogFooter><DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose><Button type="submit" disabled={isLoadingSettings}>Add Category</Button></DialogFooter>
            </form></RHFFormProvider>
          </DialogContent>
      </Dialog>

      <Dialog open={isAddUnitDialogOpen} onOpenChange={setIsAddUnitDialogOpen}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader><DialogTitle>Add New Unit</DialogTitle><DialogDescription>Enter the name for the new unit.</DialogDescription></DialogHeader>
             <RHFFormProvider {...newUnitForm}><form onSubmit={newUnitForm.handleSubmit(handleAddNewUnitSubmit)} className="grid gap-4 py-4">
                <FormField control={newUnitForm.control} name="name" render={({ field }) => (<FormItem><FormLabel htmlFor="new-unit-name">Unit Name</FormLabel><FormControl><Input id="new-unit-name" placeholder="e.g., Pieces, Box" {...field} /></FormControl><FormMessage /></FormItem>)} />
                <DialogFooter><DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose><Button type="submit" disabled={isLoadingSettings}>Add Unit</Button></DialogFooter>
            </form></RHFFormProvider>
          </DialogContent>
      </Dialog>

      <Dialog open={isAddSupplierDialogOpen} onOpenChange={setIsAddSupplierDialogOpen}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader><DialogTitle>Add New Supplier</DialogTitle><DialogDescription>Enter the name for the new supplier.</DialogDescription></DialogHeader>
            <RHFFormProvider {...newSupplierForm}><form onSubmit={newSupplierForm.handleSubmit(handleAddNewSupplierSubmit)} className="grid gap-4 py-4">
                <FormField control={newSupplierForm.control} name="name" render={({ field }) => (<FormItem><FormLabel htmlFor="new-supplier-name">Supplier Name</FormLabel><FormControl><Input id="new-supplier-name" placeholder="e.g., School Supplies Inc." {...field} /></FormControl><FormMessage /></FormItem>)} />
                <DialogFooter><DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose><Button type="submit" disabled={isLoadingSettings}>Add Supplier</Button></DialogFooter>
            </form></RHFFormProvider>
          </DialogContent>
      </Dialog>

      <Dialog open={isAddLocationDialogOpen} onOpenChange={setIsAddLocationDialogOpen}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader><DialogTitle>Add New Storage Location</DialogTitle><DialogDescription>Enter the details for the new storage location.</DialogDescription></DialogHeader>
            <RHFFormProvider {...newLocationForm}><form onSubmit={newLocationForm.handleSubmit(handleAddNewLocationSubmit)} className="space-y-4 py-4">
                <FormField control={newLocationForm.control} name="name" render={({ field }) => (<FormItem><FormLabel>Name *</FormLabel><FormControl><Input placeholder="e.g., Main Store - Shelf A1" {...field} /></FormControl><FormMessage /></FormItem>)} />
                <FormField control={newLocationForm.control} name="description" render={({ field }) => (<FormItem><FormLabel>Description</FormLabel><FormControl><Input placeholder="Optional details" {...field} /></FormControl><FormMessage /></FormItem>)} />
                <DialogFooter><DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose><Button type="submit" disabled={isLoadingInventory}>Add Location</Button></DialogFooter>
            </form></RHFFormProvider>
          </DialogContent>
      </Dialog>
    </div>
  );
}

    