
'use client';

import * as React from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { useFieldArray } from "react-hook-form";
import { PlusCircle, Trash2, Check, ChevronsUpDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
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
import type { Item, StaffMember, Grade, Requisition } from '@/lib/types'; // Added Requisition
import type { RequisitionFormValues } from '@/lib/schemas';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { useSettingsStore, useInventoryStore } from '@/lib/store'; // Removed useRequisitionStore as it's not used here
import { useToast } from '@/hooks/use-toast'; 
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogClose } from "@/components/ui/dialog";


const requesterTypes = [
    { value: 'Staff', label: 'Staff Member' },
    { value: 'Grade', label: 'Grade/Class' },
];

// Define defaultRequisitionFormValues as a stable constant
export const defaultRequisitionFormValues: RequisitionFormValues = {
  requesterType: "",
  requesterId: "",
  reason: "",
  items: [{ itemId: "", itemName: "", quantityRequested: 1, itemDescription: "", itemUnit: "" }],
};

interface RequisitionFormProps {
  form: UseFormReturn<RequisitionFormValues>;
  inventoryItems: Item[];
  staffMembers: StaffMember[];
  grades: Grade[];
  isEditing?: boolean;
  editingRequisition?: Requisition | null; // Pass the full requisition object for editing
}

export function RequisitionForm({
  form,
  inventoryItems,
  staffMembers,
  grades,
  isEditing = false,
  editingRequisition,
}: RequisitionFormProps) {
  const { units, addUnit } = useSettingsStore();
  const { getItemById } = useInventoryStore(); // getItemById for populating details
  const { toast } = useToast(); 

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  const selectedRequesterType = form.watch("requesterType");
  
  const [openComboboxIndex, setOpenComboboxIndex] = React.useState<number | null>(null);
  const [isAddUnitDialogOpen, setIsAddUnitDialogOpen] = React.useState<Record<number, boolean>>({});
  const [newUnitName, setNewUnitName] = React.useState('');
  const [unitErrorMessage, setUnitErrorMessage] = React.useState('');

  React.useEffect(() => {
    if (isEditing && editingRequisition) {
        form.reset({
            requesterType: editingRequisition.requestedBy.type,
            requesterId: editingRequisition.requestedBy.id,
            reason: editingRequisition.reason || "",
            items: editingRequisition.items.map(item => ({
                itemId: item.itemId,
                itemName: item.itemName,
                itemDescription: item.itemDescription || "",
                itemUnit: item.itemUnit || "",
                quantityRequested: item.quantityRequested,
            })),
        });
    } else if (!isEditing) {
        // form.reset(defaultRequisitionFormValues); // This was causing issues if form was shared; handled by parent
    }
  // Dependencies: editingRequisition for edit mode, form.reset (stable), isEditing.
  // If editingRequisition object reference is stable from parent, this is fine.
  }, [isEditing, editingRequisition, form]);


  const comboboxItems = React.useMemo(() => {
    return inventoryItems.map(item => ({
      id: item.id,
      name: item.name,
      unit: item.unit,
      description: item.description,
      stock: item.quantity,
      isNew: false, 
    })).sort((a, b) => a.name.localeCompare(b.name));
  }, [inventoryItems]);


  const handleAddNewUnit = (index: number) => {
    if (!newUnitName.trim()) {
      setUnitErrorMessage("Unit name cannot be empty.");
      return;
    }
    const result = addUnit(newUnitName.trim());
    if (result.success) {
      form.setValue(`items.${index}.itemUnit`, newUnitName.trim(), { shouldValidate: true });
      toast({ title: "Unit Added", description: result.message || `Successfully added unit "${newUnitName.trim()}".` });
      setIsAddUnitDialogOpen(prev => ({ ...prev, [index]: false }));
      setNewUnitName('');
      setUnitErrorMessage('');
    } else {
      setUnitErrorMessage(result.message || 'Failed to add unit.');
      toast({ title: "Error Adding Unit", description: result.message || 'Failed to add unit.', variant: "destructive" });
    }
  };


  return (
    <div className="space-y-6 py-4 max-h-[70vh] overflow-y-auto pr-2">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField
          control={form.control}
          name="requesterType"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Requesting For *</FormLabel>
              <Select 
                onValueChange={(value) => {
                    field.onChange(value);
                    form.setValue('requesterId', ''); 
                }} 
                value={field.value ?? ''} 
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select who needs the items" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {requesterTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                  ))}
                   {requesterTypes.length === 0 && <SelectItem value="NO_REQUESTER_TYPES_PLACEHOLDER" disabled>No requester types available</SelectItem>}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="requesterId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Specific {selectedRequesterType || 'Requester'} *</FormLabel>
              <Select
                onValueChange={field.onChange}
                value={field.value ?? ''}
                disabled={!selectedRequesterType}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder={`Select the ${selectedRequesterType?.toLowerCase() || 'requester'}`} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {selectedRequesterType === 'Staff' && staffMembers.filter(s => s && typeof s.id === 'string' && s.id.trim() !== "").map((staff) => (
                    <SelectItem key={staff.id} value={staff.id}>{staff.name} ({staff.role})</SelectItem>
                  ))}
                  {selectedRequesterType === 'Grade' && grades.filter(g => g && typeof g.id === 'string' && g.id.trim() !== "").map((grade) => (
                    <SelectItem key={grade.id} value={grade.id}>{grade.name}</SelectItem>
                  ))}
                  {(!selectedRequesterType || (selectedRequesterType === 'Staff' && staffMembers.filter(s => s && typeof s.id === 'string' && s.id.trim() !== "").length === 0) || (selectedRequesterType === 'Grade' && grades.filter(g => g && typeof g.id === 'string' && g.id.trim() !== "").length === 0)) && (
                    <SelectItem value="NO_OPTIONS_PLACEHOLDER_REQ_FORM" disabled>No {selectedRequesterType?.toLowerCase() || 'requester'}s available</SelectItem>
                  )}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <FormField
        control={form.control}
        name="reason"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Reason for Request</FormLabel>
            <FormControl>
              <Textarea
                placeholder="Briefly explain why the items are needed (optional)"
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
        <FormLabel className="text-base font-semibold">Requested Items *</FormLabel>
        {form.formState.errors.items?.root && (
          <p className="text-sm font-medium text-destructive">
            {form.formState.errors.items.root.message}
          </p>
        )}
        {fields.map((field, index) => (
          <div key={field.id} className="grid grid-cols-1 sm:grid-cols-12 items-start gap-x-4 gap-y-2 p-4 border rounded-md bg-muted/30">
            {/* Item Name Combobox */}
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
                          className={cn(
                            "w-full justify-between h-11 text-base py-2.5", // Increased height, font size, and vertical padding
                            !itemNameField.value && "text-muted-foreground"
                          )}
                        >
                          {itemNameField.value ? comboboxItems.find((item) => item.name === itemNameField.value)?.name || itemNameField.value : "Select or type item"}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                      <Command>
                        <CommandInput
                          value={itemNameField.value || ''}
                          onValueChange={(currentInputValue) => {
                            itemNameField.onChange(currentInputValue);
                            const currentItemId = form.getValues(`items.${index}.itemId`);
                            if (currentItemId) {
                              const inventoryItemWithThisId = inventoryItems.find(invItem => invItem.id === currentItemId);
                              if (inventoryItemWithThisId && inventoryItemWithThisId.name.toLowerCase() !== currentInputValue.toLowerCase()) {
                                form.setValue(`items.${index}.itemId`, undefined, { shouldValidate: false});
                                form.setValue(`items.${index}.itemDescription`, '', { shouldValidate: false });
                                form.setValue(`items.${index}.itemUnit`, '', { shouldValidate: false });
                              }
                            }
                          }}
                          placeholder="Search or type new item..."
                        />
                        <CommandList>
                          <CommandEmpty>No inventory item found. Type the full name to add as a new item request.</CommandEmpty>
                          <CommandGroup>
                            {comboboxItems.map((item) => (
                              <CommandItem
                                value={item.name}
                                key={item.id ?? `new-item-${item.name}`} 
                                onSelect={() => {
                                  form.setValue(`items.${index}.itemName`, item.name, { shouldValidate: true });
                                  form.setValue(`items.${index}.itemId`, item.id, { shouldValidate: true });
                                  form.setValue(`items.${index}.itemDescription`, item.description || "", { shouldValidate: true });
                                  form.setValue(`items.${index}.itemUnit`, item.unit || "", { shouldValidate: true });
                                  setOpenComboboxIndex(null);
                                }}
                              >
                                <Check className={cn("mr-2 h-4 w-4", form.getValues(`items.${index}.itemId`) === item.id ? "opacity-100" : "opacity-0")} />
                                {item.name} {item.unit ? `(${item.unit})` : ''}
                                {item.stock !== undefined && <Badge variant="outline" className="ml-auto">Stock: {item.stock}</Badge>}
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

            {/* Item Description */}
            <FormField
              control={form.control}
              name={`items.${index}.itemDescription`}
              render={({ field: descField }) => (
                <FormItem className="sm:col-span-6 md:col-span-3">
                  {index === 0 && <FormLabel className="sm:hidden md:block">Description</FormLabel>}
                  <FormControl><Input placeholder="Item description (optional)" {...descField} value={descField.value ?? ''} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            {/* Item Unit */}
            <FormField
              control={form.control}
              name={`items.${index}.itemUnit`}
              render={({ field: unitField }) => (
                <FormItem className="sm:col-span-3 md:col-span-2">
                  {index === 0 && <FormLabel className="sm:hidden md:block">Unit *</FormLabel>}
                  <Select
                    onValueChange={(value) => {
                      if (value === "__ADD_NEW_UNIT_REQ_FORM__") {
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
                      <SelectGroup>{units.filter(u => typeof u === 'string' && u.trim() !== "").map((unit) => (<SelectItem key={unit} value={unit}>{unit}</SelectItem>))}</SelectGroup>
                      <SelectGroup><SelectItem value="__ADD_NEW_UNIT_REQ_FORM__" className="font-semibold text-primary">+ Add New Unit</SelectItem></SelectGroup>
                      {units.filter(u => typeof u === 'string' && u.trim() !== "").length === 0 && (<SelectItem value="NO_UNITS_PLACEHOLDER_REQ_FORM_ITEM" disabled>No units - add one</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Quantity Requested */}
            <FormField
              control={form.control}
              name={`items.${index}.quantityRequested`}
              render={({ field: quantityField }) => (
                <FormItem className="sm:col-span-2 md:col-span-1">
                  {index === 0 && <FormLabel className="sm:hidden md:block">Qty *</FormLabel>}
                  <FormControl>
                    <Input type="number" min="1" placeholder="Qty" {...quantityField} className="w-full min-w-[70px] md:w-20" onChange={e => quantityField.onChange(parseInt(e.target.value, 10) || 0)} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Remove Button */}
            <div className="sm:col-span-1 md:col-span-2 flex items-end justify-end sm:justify-start md:justify-end">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => remove(index)}
                disabled={fields.length <= 1}
                className="text-destructive hover:bg-destructive/10 mt-2 sm:mt-0 self-end shrink-0"
                aria-label="Remove item"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => append({ itemId: "", itemName: "", quantityRequested: 1, itemDescription: "", itemUnit: "" })}
          className="mt-2"
        >
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Another Item
        </Button>
      </div>

       {/* Sub-Dialogs for Adding New Unit (one per item row) */}
       {fields.map((_, index) => (
        isAddUnitDialogOpen[index] && (
          <Dialog key={`add-unit-dialog-req-form-${index}`} open={isAddUnitDialogOpen[index]} onOpenChange={(isOpen) => setIsAddUnitDialogOpen(prev => ({ ...prev, [index]: isOpen }))}>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader><DialogTitle>Add New Unit</DialogTitle><DialogDescription>Enter the name for the new unit of measurement.</DialogDescription></DialogHeader>
              <div className="grid gap-4 py-4"><Input id={`new-unit-name-req-form-${index}`} value={newUnitName} onChange={(e) => { setNewUnitName(e.target.value); setUnitErrorMessage(''); }} placeholder="e.g., Pieces, Box" />{unitErrorMessage && <p className="text-sm text-destructive">{unitErrorMessage}</p>}</div>
              <DialogFooter><DialogClose asChild><Button type="button" variant="outline" onClick={() => { setIsAddUnitDialogOpen(prev => ({ ...prev, [index]: false })); setNewUnitName(''); setUnitErrorMessage(''); }}>Cancel</Button></DialogClose><Button type="button" onClick={() => handleAddNewUnit(index)}>Add Unit</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        )
      ))}
    </div>
  );
}

