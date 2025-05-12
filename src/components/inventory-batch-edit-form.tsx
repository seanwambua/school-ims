
'use client';

import * as React from 'react';
import type { UseFormReturn } from 'react-hook-form';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import type { ItemBatchEditFormValues } from '@/lib/schemas';
import type { StorageLocation } from '@/lib/types';
import { useSettingsStore } from '@/lib/store';

interface InventoryBatchEditFormProps {
  form: UseFormReturn<ItemBatchEditFormValues>;
  categories: string[];
  units: string[];
  locations: StorageLocation[];
  suppliers: string[];
}

export function InventoryBatchEditForm({
  form,
  categories,
  units,
  locations,
  suppliers,
}: InventoryBatchEditFormProps) {
  const { control, watch } = form;
  const { addCategory, addUnit, addSupplier: addSupplierToSettings } = useSettingsStore(); // Assuming addLocation is handled differently or not needed here for batch

  const watchFieldsToUpdate = watch([
    'updateCategory',
    'updateUnit',
    'updateLocation',
    'updateSupplier',
    'updateReorderPoint',
  ]);

  const [isAddingCategory, setIsAddingCategory] = React.useState(false);
  const [newCategory, setNewCategory] = React.useState("");
  const [isAddingUnit, setIsAddingUnit] = React.useState(false);
  const [newUnit, setNewUnit] = React.useState("");
  const [isAddingSupplier, setIsAddingSupplier] = React.useState(false);
  const [newSupplier, setNewSupplier] = React.useState("");


  const handleAddNewOption = (
    type: 'category' | 'unit' | 'supplier',
    value: string,
    setValueFunc: (field: keyof ItemBatchEditFormValues, val: string) => void,
    addFunc: (name: string) => { success: boolean, message?: string },
    setAddingFunc: (isAdding: boolean) => void,
    setNewValueFunc: (val: string) => void
  ) => {
    if (!value.trim()) return;
    const result = addFunc(value.trim());
    if (result.success) {
      setValueFunc(type as keyof ItemBatchEditFormValues, value.trim());
      setAddingFunc(false);
      setNewValueFunc("");
    } else {
      form.setError(type as keyof ItemBatchEditFormValues, { message: result.message || `Failed to add ${type}` });
    }
  };


  return (
    <div className="space-y-4 py-2 max-h-[60vh] overflow-y-auto pr-2">
      <p className="text-sm text-muted-foreground">
        Select the fields you want to update for the selected items. Only checked fields will be applied.
      </p>

      {/* Category */}
      <FormField
        control={control}
        name="updateCategory"
        render={({ field }) => (
          <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-4 shadow-sm">
            <FormControl>
              <Checkbox
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            </FormControl>
            <div className="space-y-1 leading-none flex-grow">
              <FormLabel>Update Category</FormLabel>
              {field.value && (
                <FormField
                  control={control}
                  name="category"
                  render={({ field: categoryField }) => (
                    <FormItem className="mt-2">
                       <Select 
                        onValueChange={(val) => {
                          if (val === '__ADD_NEW__') {
                            setIsAddingCategory(true); setNewCategory('');
                          } else { categoryField.onChange(val); }
                        }} 
                        value={categoryField.value || ""}
                      >
                        <FormControl><SelectTrigger><SelectValue placeholder="Select new category" /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectGroup>
                            {categories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                             {categories.length === 0 && <SelectItem value="NO_CAT_PLACEHOLDER_BATCH_EDIT" disabled>No categories available</SelectItem>}
                          </SelectGroup>
                          <SelectItem value="__ADD_NEW__" className="text-primary font-semibold"> + Add New Category</SelectItem>
                        </SelectContent>
                      </Select>
                      {isAddingCategory && (
                        <div className="flex items-center gap-2 mt-2">
                          <Input value={newCategory} onChange={e => setNewCategory(e.target.value)} placeholder="New category name"/>
                          <button type="button" onClick={() => handleAddNewOption('category', newCategory, form.setValue, addCategory, setIsAddingCategory, setNewCategory)} className="text-xs p-1 border rounded">Add</button>
                        </div>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>
          </FormItem>
        )}
      />

      {/* Unit */}
       <FormField
        control={control}
        name="updateUnit"
        render={({ field }) => (
          <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-4 shadow-sm">
            <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl>
            <div className="space-y-1 leading-none flex-grow">
              <FormLabel>Update Unit</FormLabel>
              {field.value && (
                <FormField
                  control={control}
                  name="unit"
                  render={({ field: unitField }) => (
                    <FormItem className="mt-2">
                      <Select 
                        onValueChange={(val) => {
                          if (val === '__ADD_NEW__') {
                            setIsAddingUnit(true); setNewUnit('');
                          } else { unitField.onChange(val); }
                        }} 
                        value={unitField.value || ""}
                      >
                        <FormControl><SelectTrigger><SelectValue placeholder="Select new unit" /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectGroup>{units.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}
                           {units.length === 0 && <SelectItem value="NO_UNIT_PLACEHOLDER_BATCH_EDIT" disabled>No units available</SelectItem>}
                          </SelectGroup>
                          <SelectItem value="__ADD_NEW__" className="text-primary font-semibold"> + Add New Unit</SelectItem>
                        </SelectContent>
                      </Select>
                       {isAddingUnit && (
                        <div className="flex items-center gap-2 mt-2">
                          <Input value={newUnit} onChange={e => setNewUnit(e.target.value)} placeholder="New unit name"/>
                          <button type="button" onClick={() => handleAddNewOption('unit', newUnit, form.setValue, addUnit, setIsAddingUnit, setNewUnit)} className="text-xs p-1 border rounded">Add</button>
                        </div>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>
          </FormItem>
        )}
      />

      {/* Location */}
      <FormField
        control={control}
        name="updateLocation"
        render={({ field }) => (
          <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-4 shadow-sm">
            <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl>
            <div className="space-y-1 leading-none flex-grow">
              <FormLabel>Update Location</FormLabel>
              {field.value && (
                <FormField
                  control={control}
                  name="location"
                  render={({ field: locationField }) => (
                    <FormItem className="mt-2">
                      <Select onValueChange={locationField.onChange} value={locationField.value || ""}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Select new location" /></SelectTrigger></FormControl>
                        <SelectContent>
                          {locations.map(loc => <SelectItem key={loc.id} value={loc.name}>{loc.name}</SelectItem>)}
                          {locations.length === 0 && <SelectItem value="NO_LOC_PLACEHOLDER_BATCH_EDIT" disabled>No locations available</SelectItem>}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>
          </FormItem>
        )}
      />

       {/* Supplier */}
      <FormField
        control={control}
        name="updateSupplier"
        render={({ field }) => (
          <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-4 shadow-sm">
            <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl>
            <div className="space-y-1 leading-none flex-grow">
              <FormLabel>Update Supplier</FormLabel>
              {field.value && (
                <FormField
                  control={control}
                  name="supplier"
                  render={({ field: supplierField }) => (
                    <FormItem className="mt-2">
                      <Select 
                        onValueChange={(val) => {
                           if (val === '__ADD_NEW__') {
                            setIsAddingSupplier(true); setNewSupplier('');
                          } else { supplierField.onChange(val); }
                        }} 
                        value={supplierField.value || ""}
                      >
                        <FormControl><SelectTrigger><SelectValue placeholder="Select new supplier" /></SelectTrigger></FormControl>
                        <SelectContent>
                           <SelectGroup>{suppliers.map(sup => <SelectItem key={sup} value={sup}>{sup}</SelectItem>)}
                            {suppliers.length === 0 && <SelectItem value="NO_SUP_PLACEHOLDER_BATCH_EDIT" disabled>No suppliers available</SelectItem>}
                           </SelectGroup>
                           <SelectItem value="__ADD_NEW__" className="text-primary font-semibold"> + Add New Supplier</SelectItem>
                        </SelectContent>
                      </Select>
                       {isAddingSupplier && (
                        <div className="flex items-center gap-2 mt-2">
                          <Input value={newSupplier} onChange={e => setNewSupplier(e.target.value)} placeholder="New supplier name"/>
                          <button type="button" onClick={() => handleAddNewOption('supplier', newSupplier, form.setValue, addSupplierToSettings, setIsAddingSupplier, setNewSupplier)} className="text-xs p-1 border rounded">Add</button>
                        </div>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>
          </FormItem>
        )}
      />

      {/* Reorder Point */}
      <FormField
        control={control}
        name="updateReorderPoint"
        render={({ field }) => (
          <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-4 shadow-sm">
            <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl>
            <div className="space-y-1 leading-none flex-grow">
              <FormLabel>Update Reorder Point</FormLabel>
              {field.value && (
                <FormField
                  control={control}
                  name="reorderPoint"
                  render={({ field: reorderField }) => (
                    <FormItem className="mt-2">
                      <FormControl>
                        <Input type="number" min="0" placeholder="New reorder point" {...reorderField} onChange={e => reorderField.onChange(parseInt(e.target.value,10) || 0)} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>
          </FormItem>
        )}
      />
    </div>
  );
}
