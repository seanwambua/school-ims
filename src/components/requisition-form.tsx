
'use client';

import * as React from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { useFieldArray, FormProvider as RHFFormProvider, useForm as useReactHookForm } from "react-hook-form"; // Added FormProvider and useReactHookForm
import { zodResolver } from "@hookform/resolvers/zod"; // Added zodResolver
import { PlusCircle, Trash2, Check, ChevronsUpDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
  // FormProvider, // This is from react-hook-form, already imported as RHFFormProvider
} from "@/components/ui/form"; // This Form is from shadcn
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
import type { Item, StaffMember, Grade, Requisition } from '@/lib/types';
import type { RequisitionFormValues, StaffFormValues, UnitFormValues } from '@/lib/schemas'; // Added UnitFormValues
import { staffFormSchema, unitFormSchema } from '@/lib/schemas'; // Added unitFormSchema
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { useSettingsStore, useInventoryStore } from '@/lib/store';
import { useToast } from '@/hooks/use-toast'; 
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogClose } from "@/components/ui/dialog";


const requesterTypes = [
    { value: 'Staff', label: 'Staff Member' },
    { value: 'Grade', label: 'Grade/Class' },
];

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
  editingRequisition?: Requisition | null;
}

export function RequisitionForm({
  form,
  inventoryItems,
  staffMembers: initialStaffMembers, // Renamed to avoid conflict with store
  grades: initialGrades,             // Renamed to avoid conflict with store
  isEditing = false,
  editingRequisition,
}: RequisitionFormProps) {
  const { units, addUnit, addStaffMember } = useSettingsStore();
  const storeStaffMembers = useSettingsStore(state => state.staffMembers);
  const storeGrades = useSettingsStore(state => state.grades);
  const { getItemById } = useInventoryStore();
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

  const [isAddStaffDialogOpen, setIsAddStaffDialogOpen] = React.useState(false);
  const newStaffForm = useReactHookForm<StaffFormValues>({
    resolver: zodResolver(staffFormSchema),
    defaultValues: { name: "", role: "", department: "", email: "", phone: "" },
  });
  
  const newUnitForm = useReactHookForm<UnitFormValues>({
    resolver: zodResolver(unitFormSchema),
    defaultValues: { name: "" },
  });


  React.useEffect(() => {
    if (isEditing && editingRequisition) {
        form.reset({
            requesterType: editingRequisition.requestedByType,
            requesterId: editingRequisition.requestedByStaffId || editingRequisition.requestedByGradeId || "",
            reason: editingRequisition.reason || "",
            items: editingRequisition.items.map(item => ({
                itemId: item.inventoryItemId || undefined,
                itemName: item.itemName,
                itemDescription: item.itemDescription || "",
                itemUnit: item.itemUnit || "",
                quantityRequested: item.quantityRequested,
            })),
        });
    }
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


  const handleAddNewUnit = async (index: number, values: UnitFormValues) => {
    const result = await addUnit({ name: values.name.trim() });
    if (result.success && result.data) {
      form.setValue(`items.${index}.itemUnit`, result.data.name, { shouldValidate: true });
      toast({ title: "Unit Added", description: `Successfully added unit "${result.data.name}".` });
      setIsAddUnitDialogOpen(prev => ({ ...prev, [index]: false }));
      newUnitForm.reset();
    } else {
      newUnitForm.setError("name", {type: "manual", message: result.message || "Failed to add unit."});
    }
  };

  const handleAddNewStaffSubmit = (values: StaffFormValues) => {
    const result = addStaffMember(values);
    if (result.success && result.data) {
      form.setValue('requesterId', result.data.id, { shouldValidate: true });
      toast({ title: "Staff Member Added", description: `"${result.data.name}" has been added.` });
      setIsAddStaffDialogOpen(false);
      newStaffForm.reset();
    } else {
      newStaffForm.setError(result.message?.toLowerCase().includes("name") ? "name" : "role", { 
        type: "manual", 
        message: result.message || "Failed to add staff member." 
      });
      toast({ title: "Error", description: result.message || "Failed to add staff member.", variant: "destructive" });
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
                onValueChange={(value) => {
                  if (value === "__ADD_NEW_STAFF__" && selectedRequesterType === 'Staff') {
                    newStaffForm.reset({ name: "", role: "" });
                    setIsAddStaffDialogOpen(true);
                  } else {
                    field.onChange(value);
                  }
                }}
                value={field.value ?? ''}
                disabled={!selectedRequesterType}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder={`Select the ${selectedRequesterType?.toLowerCase() || 'requester'}`} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {selectedRequesterType === 'Staff' && (
                    <>
                      <SelectGroup>
                        {storeStaffMembers.filter(s => s && typeof s.id === 'string' && s.id.trim() !== "").map((staff) => (
                          <SelectItem key={staff.id} value={staff.id}>{staff.name} ({staff.role})</SelectItem>
                        ))}
                        {storeStaffMembers.filter(s => s && typeof s.id === 'string' && s.id.trim() !== "").length === 0 && (
                           <SelectItem value="NO_STAFF_PLACEHOLDER_REQ_FORM" disabled>No staff members available - add one</SelectItem>
                        )}
                      </SelectGroup>
                      <SelectGroup>
                          <SelectItem value="__ADD_NEW_STAFF__" className="font-semibold text-primary">
                              + Add New Staff Member
                          </SelectItem>
                      </SelectGroup>
                    </>
                  )}
                  {selectedRequesterType === 'Grade' && storeGrades.filter(g => g && typeof g.id === 'string' && g.id.trim() !== "").map((grade) => (
                    <SelectItem key={grade.id} value={grade.id}>{grade.name}</SelectItem>
                  ))}
                  {(!selectedRequesterType || (selectedRequesterType === 'Grade' && storeGrades.filter(g => g && typeof g.id === 'string' && g.id.trim() !== "").length === 0)) && (
                    <SelectItem value="NO_OPTIONS_PLACEHOLDER_REQ_FORM" disabled>No {selectedRequesterType ? `${selectedRequesterType.toLowerCase()}s` : 'requester'} available</SelectItem>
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
                            "w-full justify-between h-11 text-base py-2.5",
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
            
            <FormField
              control={form.control}
              name={`items.${index}.itemUnit`}
              render={({ field: unitField }) => (
                <FormItem className="sm:col-span-3 md:col-span-2">
                  {index === 0 && <FormLabel className="sm:hidden md:block">Unit *</FormLabel>}
                  <Select
                    onValueChange={(value) => {
                      if (value === "__ADD_NEW_UNIT_REQ_FORM__") {
                        newUnitForm.reset({name: ""});
                        setIsAddUnitDialogOpen(prev => ({ ...prev, [index]: true }));
                      } else {
                        unitField.onChange(value);
                      }
                    }}
                    value={unitField.value || ""}
                  >
                    <FormControl><SelectTrigger><SelectValue placeholder="Unit" /></SelectTrigger></FormControl>
                    <SelectContent position="popper">
                      <SelectGroup>{units.map((unit) => (<SelectItem key={unit.id} value={unit.name}>{unit.name}</SelectItem>))}</SelectGroup>
                      <SelectGroup><SelectItem value="__ADD_NEW_UNIT_REQ_FORM__" className="font-semibold text-primary">+ Add New Unit</SelectItem></SelectGroup>
                      {units.length === 0 && (<SelectItem value="NO_UNITS_PLACEHOLDER_REQ_FORM_ITEM" disabled>No units - add one</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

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

      {fields.map((_, index) => (
        isAddUnitDialogOpen[index] && (
          <Dialog key={`add-unit-dialog-req-form-${index}`} open={isAddUnitDialogOpen[index]} onOpenChange={(isOpen) => setIsAddUnitDialogOpen(prev => ({ ...prev, [index]: isOpen }))}>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader><DialogTitle>Add New Unit</DialogTitle><DialogDescription>Enter the name for the new unit of measurement.</DialogDescription></DialogHeader>
              <RHFFormProvider {...newUnitForm}>
                <form onSubmit={newUnitForm.handleSubmit((values) => handleAddNewUnit(index, values))} className="grid gap-4 py-4">
                   <FormField control={newUnitForm.control} name="name" render={({ field }) => (
                     <FormItem>
                       <FormLabel htmlFor={`new-unit-name-req-form-${index}`}>Unit Name</FormLabel>
                       <FormControl>
                          <Input id={`new-unit-name-req-form-${index}`} placeholder="e.g., Pieces, Box" {...field} />
                       </FormControl>
                       <FormMessage />
                     </FormItem>
                   )} />
                  <DialogFooter>
                    <DialogClose asChild><Button type="button" variant="outline" onClick={() => { setIsAddUnitDialogOpen(prev => ({ ...prev, [index]: false })); newUnitForm.reset();}}>Cancel</Button></DialogClose>
                    <Button type="submit" disabled={newUnitForm.formState.isSubmitting}>Add Unit</Button>
                  </DialogFooter>
                </form>
              </RHFFormProvider>
            </DialogContent>
          </Dialog>
        )
      ))}

      <Dialog open={isAddStaffDialogOpen} onOpenChange={setIsAddStaffDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Staff Member</DialogTitle>
            <DialogDescription>Enter the details for the new staff member.</DialogDescription>
          </DialogHeader>
          <RHFFormProvider {...newStaffForm}> {/* Use RHFFormProvider for the sub-form */}
            <form onSubmit={newStaffForm.handleSubmit(handleAddNewStaffSubmit)} className="space-y-4 py-2">
              <FormField
                control={newStaffForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name *</FormLabel>
                    <FormControl><Input placeholder="e.g., Jane Doe" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={newStaffForm.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Role *</FormLabel>
                    <FormControl><Input placeholder="e.g., Teacher, Librarian" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                  control={newStaffForm.control}
                  name="department"
                  render={({ field }) => (<FormItem><FormLabel>Department</FormLabel><FormControl><Input placeholder="e.g., Science, Administration" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)}
              />
              <FormField
                  control={newStaffForm.control}
                  name="email"
                  render={({ field }) => (<FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" placeholder="e.g., jane.doe@school.org" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)}
              />
              <FormField
                  control={newStaffForm.control}
                  name="phone"
                  render={({ field }) => (<FormItem><FormLabel>Phone</FormLabel><FormControl><Input placeholder="e.g., +1-555-123-4567" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)}
              />
              <DialogFooter>
                <DialogClose asChild><Button type="button" variant="outline" onClick={() => { setIsAddStaffDialogOpen(false); newStaffForm.reset();}}>Cancel</Button></DialogClose>
                <Button type="submit" disabled={newStaffForm.formState.isSubmitting}>
                    {newStaffForm.formState.isSubmitting ? "Adding..." : "Add Staff"}
                </Button>
              </DialogFooter>
            </form>
          </RHFFormProvider>
        </DialogContent>
      </Dialog>
    </div>
  );
}
