'use client';

import * as React from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { useFieldArray } from "react-hook-form";
import { PlusCircle, Trash2, Check, ChevronsUpDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    SelectGroup,
} from "@/components/ui/select";
import {
  Dialog as SubDialog, 
  DialogContent as SubDialogContent,
  DialogDescription as SubDialogDescription,
  DialogFooter as SubDialogFooter,
  DialogHeader as SubDialogHeader,
  DialogTitle as SubDialogTitle,
  DialogClose as SubDialogClose,
} from "@/components/ui/dialog";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { Item as InventoryItemType } from '@/lib/types';
import type { PurchaseOrderFormValues, NewSupplierFormValues } from '@/lib/schemas';
import { newSupplierFormSchema } from '@/lib/schemas';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { useForm as useReactHookForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useToast } from '@/hooks/use-toast';

interface PurchaseOrderFormProps {
  form: UseFormReturn<PurchaseOrderFormValues>;
  inventoryItems: InventoryItemType[];
  suppliers: string[];
  units: string[];
  addSupplier: (name: string) => { success: boolean, message?: string };
  addUnit: (name: string) => { success: boolean, message?: string };
  isEditing?: boolean;
}

export function PurchaseOrderForm({
  form,
  inventoryItems,
  suppliers,
  units,
  addSupplier,
  addUnit,
  isEditing = false,
}: PurchaseOrderFormProps) {
  const { toast } = useToast();
  const [isAddSupplierDialogOpen, setIsAddSupplierDialogOpen] = React.useState(false);
  const [openComboboxIndex, setOpenComboboxIndex] = React.useState<number | null>(null);
  const [isAddUnitDialogOpen, setIsAddUnitDialogOpen] = React.useState<Record<number, boolean>>({});
  const [newUnitName, setNewUnitName] = React.useState('');
  const [unitErrorMessage, setUnitErrorMessage] = React.useState('');

  const newSupplierForm = useReactHookForm<NewSupplierFormValues>({
    resolver: zodResolver(newSupplierFormSchema),
    defaultValues: { name: "" },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  const watchedItems = form.watch('items');
  const watchedItemNamesAndUnits = React.useMemo(() => 
    watchedItems.map(i => `${i.itemName?.toLowerCase()}-${i.unit?.toLowerCase()}`).join(','),
  [watchedItems]);


  const comboboxItems = React.useMemo(() => {
    const itemsMap = new Map<string, { id?: string; name: string; unit?: string; description?: string; stock?: number; isNew?: boolean }>();
    inventoryItems.forEach(item => {
      itemsMap.set(item.name.toLowerCase(), { id: item.id, name: item.name, unit: item.unit, description: item.description, stock: item.quantity, isNew: false });
    });
    watchedItems.forEach(poItem => {
      if (poItem.itemName && poItem.itemName.trim() !== "") {
        const lowerCaseName = poItem.itemName.trim().toLowerCase();
        if (!itemsMap.has(lowerCaseName)) {
          itemsMap.set(lowerCaseName, { name: poItem.itemName.trim(), unit: poItem.unit || "", description: poItem.description || "", isNew: true });
        } else {
           const existingMapItem = itemsMap.get(lowerCaseName);
           if (existingMapItem && poItem.unit && !existingMapItem.unit) { 
               existingMapItem.unit = poItem.unit;
           }
           if (existingMapItem && poItem.description && !existingMapItem.description) {
              existingMapItem.description = poItem.description;
           }
        }
      }
    });
    return Array.from(itemsMap.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [inventoryItems, watchedItemNamesAndUnits]);

  const handleAddNewSupplierSubmit = (values: NewSupplierFormValues) => {
    const result = addSupplier(values.name.trim());
    if (result.success) {
      form.setValue('supplier', values.name.trim());
      toast({ title: "Supplier Added", description: result.message });
      setIsAddSupplierDialogOpen(false);
      newSupplierForm.reset({ name: "" });
    } else {
      newSupplierForm.setError("name", { type: "manual", message: result.message || "Failed to add supplier." });
    }
  };

  const handleAddNewUnit = (index: number) => {
    if (!newUnitName.trim()) {
      setUnitErrorMessage("Unit name cannot be empty.");
      return;
    }
    const result = addUnit(newUnitName.trim());
    if (result.success) {
      form.setValue(`items.${index}.unit`, newUnitName.trim(), { shouldValidate: true });
      toast({ title: "Unit Added", description: result.message });
      setIsAddUnitDialogOpen(prev => ({ ...prev, [index]: false }));
      setNewUnitName('');
      setUnitErrorMessage('');
    } else {
      setUnitErrorMessage(result.message || 'Failed to add unit.');
    }
  };

  return (
    <div className="space-y-6 py-4 max-h-[70vh] overflow-y-auto pr-2">
      <FormField
        control={form.control}
        name="supplier"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Supplier</FormLabel>
            <Select
              onValueChange={(value) => {
                if (value === "__ADD_NEW_SUPPLIER__") {
                  newSupplierForm.reset({ name: "" });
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
              <SelectContent>
                <SelectGroup>
                  {suppliers.map((supplier) => (
                    <SelectItem key={supplier} value={supplier}>{supplier}</SelectItem>
                  ))}
                </SelectGroup>
                <SelectGroup>
                  <SelectItem value="__ADD_NEW_SUPPLIER__" className="font-semibold text-primary">
                    + Add New Supplier
                  </SelectItem>
                </SelectGroup>
                {suppliers.length === 0 && (
                    <SelectItem value="NO_SUPPLIERS_PLACEHOLDER_PO_FORM" disabled>No suppliers available - add one</SelectItem>
                )}
              </SelectContent>
            </Select>
            <FormDescription>You can add supplier details later if needed.</FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="notes"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Notes / Instructions</FormLabel>
            <FormControl>
              <Textarea
                placeholder="Add any specific instructions or notes for this order (optional)"
                className="resize-y min-h-[80px]"
                {...field}
                value={field.value ?? ''}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <div className="space-y-4">
        <FormLabel className="text-base font-semibold">Items to Order *</FormLabel>
        {form.formState.errors.items?.root && (
          <p className="text-sm font-medium text-destructive">
            {form.formState.errors.items.root.message}
          </p>
        )}
        {fields.map((field, index) => (
          <div key={field.id} className="grid grid-cols-1 sm:grid-cols-12 items-start gap-x-4 gap-y-2 p-4 border rounded-md bg-muted/30">
            <FormField
              control={form.control}
              name={`items.${index}.itemName`}
              render={({ field: itemNameField }) => (
                <FormItem className="sm:col-span-12 md:col-span-4">
                  {index === 0 && <FormLabel className="sm:hidden md:block">Item Name*</FormLabel>}
                  <Popover open={openComboboxIndex === index} onOpenChange={(isOpen) => setOpenComboboxIndex(isOpen ? index : null)}>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          role="combobox"
                          className={cn("w-full justify-between", !itemNameField.value && "text-muted-foreground")}
                        >
                          {itemNameField.value ? comboboxItems.find((item) => item.name === itemNameField.value)?.name || itemNameField.value : "Select or type item name"}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                      <Command>
                        <CommandInput
                          value={itemNameField.value || ''}
                          onValueChange={(val) => {
                            itemNameField.onChange(val);
                            const existingItem = inventoryItems.find(i => i.name.toLowerCase() === val.toLowerCase());
                            if (!existingItem && form.getValues(`items.${index}.itemId`)) {
                                form.setValue(`items.${index}.itemId`, undefined, { shouldValidate: false });
                                form.setValue(`items.${index}.itemDescription`, "", { shouldValidate: false });
                                form.setValue(`items.${index}.itemUnit`, "", { shouldValidate: false });
                            } else if (existingItem) {
                                // If an existing item is matched by typing, pre-fill its unit/desc but not ID yet
                                // ID is set on explicit selection from CommandItem
                                 if (!form.getValues(`items.${index}.itemUnit`)) form.setValue(`items.${index}.itemUnit`, existingItem.unit || "", { shouldValidate: false });
                                 if (!form.getValues(`items.${index}.itemDescription`)) form.setValue(`items.${index}.itemDescription`, existingItem.description || "", { shouldValidate: false });
                            }
                          }}
                          placeholder="Search item or type new..."
                        />
                        <CommandList>
                          <CommandEmpty>No item found. Type to add as new.</CommandEmpty>
                          <CommandGroup>
                            {comboboxItems.map((item) => (
                              <CommandItem
                                value={item.name}
                                key={item.id || item.name}
                                onSelect={() => {
                                  form.setValue(`items.${index}.itemName`, item.name, { shouldValidate: true });
                                  form.setValue(`items.${index}.itemId`, !item.isNew && item.id ? item.id : undefined, { shouldValidate: true });
                                  form.setValue(`items.${index}.description`, item.description || "", { shouldValidate: true });
                                  form.setValue(`items.${index}.unit`, item.unit || "", { shouldValidate: true });
                                  setOpenComboboxIndex(null);
                                }}
                              >
                                <Check className={cn("mr-2 h-4 w-4", (form.getValues(`items.${index}.itemId`) === item.id && item.id) || (form.getValues(`items.${index}.itemName`) === item.name) ? "opacity-100" : "opacity-0")} />
                                {item.name} {item.unit ? `(${item.unit})` : ''}
                                {item.stock !== undefined ? ` - Stock: ${item.stock}` : ''}
                                {item.isNew && <Badge variant="outline" className="ml-2">New</Badge>}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name={`items.${index}.description`}
              render={({ field: descField }) => (
                <FormItem className="sm:col-span-6 md:col-span-3">
                  {index === 0 && <FormLabel className="sm:hidden md:block">Description</FormLabel>}
                  <FormControl><Input placeholder="Optional item description" {...descField} value={descField.value ?? ''} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name={`items.${index}.unit`}
              render={({ field: unitField }) => (
                <FormItem className="sm:col-span-3 md:col-span-2">
                  {index === 0 && <FormLabel className="sm:hidden md:block">Unit *</FormLabel>}
                  <Select
                    onValueChange={(value) => {
                      if (value === "__ADD_NEW_UNIT__") {
                        setNewUnitName('');
                        setUnitErrorMessage('');
                        setIsAddUnitDialogOpen(prev => ({ ...prev, [index]: true }));
                      } else {
                        unitField.onChange(value);
                      }
                    }}
                    value={unitField.value || ""}
                  >
                    <FormControl><SelectTrigger><SelectValue placeholder="Unit" /></SelectTrigger></FormControl>
                    <SelectContent position="popper">
                      <SelectGroup>{units.map((unit) => (<SelectItem key={unit} value={unit}>{unit}</SelectItem>))}</SelectGroup>
                      <SelectGroup><SelectItem value="__ADD_NEW_UNIT__" className="font-semibold text-primary">+ Add New Unit</SelectItem></SelectGroup>
                      {units.length === 0 && !form.getValues(`items.${index}.itemId`) && (<SelectItem value="NO_UNITS_PLACEHOLDER_PO_FORM" disabled>No units - add one</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name={`items.${index}.quantity`}
              render={({ field: quantityField }) => (
                <FormItem className="sm:col-span-2 md:col-span-1">
                  {index === 0 && <FormLabel className="sm:hidden md:block">Qty *</FormLabel>}
                  <FormControl><Input type="number" min="1" placeholder="Qty" {...quantityField} onChange={e => quantityField.onChange(parseInt(e.target.value, 10) || 0)} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="sm:col-span-1 md:col-span-2 flex items-end justify-end sm:justify-start md:justify-end">
              <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} disabled={fields.length <= 1} className="text-destructive hover:bg-destructive/10 mt-2 sm:mt-0 self-end shrink-0" aria-label="Remove item">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" onClick={() => append({ itemName: "", quantity: 1, description: "", unit: "" })} className="mt-2">
          <PlusCircle className="mr-2 h-4 w-4" /> Add Another Item
        </Button>
      </div>

      {/* Sub-Dialog for Adding New Supplier */}
      <SubDialog open={isAddSupplierDialogOpen} onOpenChange={setIsAddSupplierDialogOpen}>
        <SubDialogContent className="sm:max-w-[425px]">
          <SubDialogHeader><SubDialogTitle>Add New Supplier</SubDialogTitle><SubDialogDescription>Enter the name for the new supplier.</SubDialogDescription></SubDialogHeader>
          <form onSubmit={newSupplierForm.handleSubmit(handleAddNewSupplierSubmit)} className="grid gap-4 py-4">
            <FormField control={newSupplierForm.control} name="name" render={({ field }) => (<FormItem><FormLabel htmlFor="new-supplier-name-po-form" className="sr-only">Supplier Name</FormLabel><FormControl><Input id="new-supplier-name-po-form" placeholder="e.g., Stationery World Inc." {...field} /></FormControl><FormMessage /></FormItem>)} />
            <SubDialogFooter><SubDialogClose asChild><Button type="button" variant="outline">Cancel</Button></SubDialogClose><Button type="submit" disabled={newSupplierForm.formState.isSubmitting}>{newSupplierForm.formState.isSubmitting ? "Adding..." : "Add Supplier"}</Button></SubDialogFooter>
          </form>
        </SubDialogContent>
      </SubDialog>

      {/* Sub-Dialogs for Adding New Unit (one per item row) */}
      {fields.map((_, index) => (
        isAddUnitDialogOpen[index] && (
          <SubDialog key={`add-unit-dialog-po-form-${index}`} open={isAddUnitDialogOpen[index]} onOpenChange={(isOpen) => setIsAddUnitDialogOpen(prev => ({ ...prev, [index]: isOpen }))}>
            <SubDialogContent className="sm:max-w-[425px]">
              <SubDialogHeader><SubDialogTitle>Add New Unit</SubDialogTitle><SubDialogDescription>Enter the name for the new unit of measurement.</SubDialogDescription></SubDialogHeader>
              <div className="grid gap-4 py-4"><Input id={`new-unit-name-po-form-${index}`} value={newUnitName} onChange={(e) => { setNewUnitName(e.target.value); setUnitErrorMessage(''); }} placeholder="e.g., Pieces, Box" />{unitErrorMessage && <p className="text-sm text-destructive">{unitErrorMessage}</p>}</div>
              <SubDialogFooter><SubDialogClose asChild><Button type="button" variant="outline" onClick={() => { setIsAddUnitDialogOpen(prev => ({ ...prev, [index]: false })); setNewUnitName(''); setUnitErrorMessage(''); }}>Cancel</Button></SubDialogClose><Button type="button" onClick={() => handleAddNewUnit(index)}>Add Unit</Button></SubDialogFooter>
            </SubDialogContent>
          </SubDialog>
        )
      ))}
    </div>
  );
}
