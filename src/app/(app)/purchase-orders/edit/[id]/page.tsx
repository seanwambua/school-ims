
'use client';

import * as React from 'react';
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm } from "react-hook-form";
import Link from "next/link";
import { ArrowLeft, PlusCircle, Trash2, Save, Check, ChevronsUpDown } from "lucide-react";
import { useRouter, useParams } from 'next/navigation';

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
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
import { useToast } from "@/hooks/use-toast";
import { useInventoryStore, useSettingsStore, usePurchaseOrderStore } from '@/lib/store';
import type { PurchaseOrderItem } from '@/lib/types';
import { purchaseOrderFormSchema, type PurchaseOrderFormValues, newSupplierFormSchema, type NewSupplierFormValues } from '@/lib/schemas';
import { cn } from '@/lib/utils';
import { logAuditEvent } from '@/lib/audit-logger';
import { Badge } from '@/components/ui/badge';


export default function EditPurchaseOrderPage() {
    const { toast } = useToast();
    const router = useRouter();
    const params = useParams();
    const poId = params.id as string;

    const { items: inventoryItems } = useInventoryStore();
    const { suppliers, addSupplier: addSupplierToStore, units, addUnit: addUnitToStore } = useSettingsStore();
    const { getPurchaseOrderById, updatePurchaseOrder } = usePurchaseOrderStore();

    const [isAddSupplierDialogOpen, setIsAddSupplierDialogOpen] = React.useState(false);
    const [openComboboxIndex, setOpenComboboxIndex] = React.useState<number | null>(null);
    const [isAddUnitDialogOpen, setIsAddUnitDialogOpen] = React.useState<Record<number, boolean>>({});
    const [newUnitName, setNewUnitName] = React.useState('');
    const [unitErrorMessage, setUnitErrorMessage] = React.useState('');

    const poToEdit = React.useMemo(() => getPurchaseOrderById(poId), [poId, getPurchaseOrderById]);

    const form = useForm<PurchaseOrderFormValues>({
        resolver: zodResolver(purchaseOrderFormSchema),
        defaultValues: {
          supplier: "",
          notes: "",
          items: [{ itemName: "", quantity: 1, description: "", unit: "" }], 
        },
    });

     const newSupplierForm = useForm<NewSupplierFormValues>({
        resolver: zodResolver(newSupplierFormSchema),
        defaultValues: { name: "" },
    });

    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: "items",
    });
    
    React.useEffect(() => {
        if (poToEdit) {
             if (poToEdit.status !== 'Draft' && poToEdit.status !== 'Pending Approval') {
                 logAuditEvent('EDIT_PO_NOT_ALLOWED', `Attempted to edit PO ${poToEdit.poNumber} with status ${poToEdit.status}`, 'failure', undefined, poId);
                 toast({
                    title: "Cannot Edit",
                    description: `Purchase Order ${poToEdit.poNumber} is ${poToEdit.status} and cannot be edited.`,
                    variant: "destructive",
                });
                router.push('/purchase-orders');
                return;
            }
            form.reset({
                supplier: poToEdit.supplier || "",
                notes: poToEdit.notes || "",
                items: poToEdit.items.map(item => ({
                    itemId: item.itemId, 
                    itemName: item.itemName,
                    quantity: item.quantity,
                    description: item.description || "",
                    unit: item.unit || "",
                })),
            });
             logAuditEvent('LOAD_EDIT_PO_FORM', `Loaded edit form for PO ${poToEdit.poNumber}`, 'info', undefined, poId);
        } else if (poId) {
             logAuditEvent('LOAD_EDIT_PO_FORM_FAILURE', `PO not found for ID: ${poId}`, 'failure', undefined, poId);
             toast({
                title: "Error",
                description: "Purchase Order not found.",
                variant: "destructive",
            });
            router.push('/purchase-orders');
        }
    }, [poToEdit, form, poId, router, toast]);


    const poItemsBeingEdited = form.watch('items');

    const comboboxItems = React.useMemo(() => {
      const itemsMap = new Map<string, { id?: string; name: string; unit?: string; stock?: number; isNew?: boolean }>();
    
      inventoryItems.forEach(item => {
        itemsMap.set(item.name.toLowerCase(), {
          id: item.id,
          name: item.name,
          unit: item.unit,
          stock: item.quantity,
          isNew: false,
        });
      });
    
      poItemsBeingEdited.forEach(poItem => {
        if (!poItem.itemId && poItem.itemName && poItem.itemName.trim() !== "") {
          const lowerCaseName = poItem.itemName.trim().toLowerCase();
          if (!itemsMap.has(lowerCaseName)) { 
            itemsMap.set(lowerCaseName, {
              name: poItem.itemName.trim(),
              unit: poItem.unit || "", 
              isNew: true,
            });
          } else { 
            const existingMapItem = itemsMap.get(lowerCaseName);
            if (existingMapItem && poItem.unit) {
                existingMapItem.unit = poItem.unit;
            }
          }
        }
      });
      return Array.from(itemsMap.values()).sort((a, b) => a.name.localeCompare(b.name));
    }, [inventoryItems, poItemsBeingEdited]);


    function onSubmit(values: PurchaseOrderFormValues) {
        if (!poToEdit) {
             toast({ title: "Error", description: "Cannot update PO, original not found.", variant: "destructive" });
            return;
        }
        const oldValues = { ...poToEdit };
        const orderItems: PurchaseOrderItem[] = values.items.map(item => ({
            itemId: item.itemId,
            itemName: item.itemName,
            quantity: item.quantity,
            description: item.description,
            unit: item.unit,
        }));
        
        try {
            updatePurchaseOrder({
                ...poToEdit,
                supplier: values.supplier,
                notes: values.notes,
                items: orderItems,
                status: poToEdit.status === 'Pending Approval' ? 'Pending Approval' : 'Draft', 
            });
            logAuditEvent('UPDATE_PO', `Updated PO ${poToEdit.poNumber}`, 'success', undefined, poId, oldValues, values);
            toast({
                title: "Purchase Order Updated",
                description: `Purchase Order ${poToEdit.poNumber} has been updated.`,
            });
            router.push('/purchase-orders');
        } catch (error: any) {
             logAuditEvent('UPDATE_PO_FAILURE', `Failed to update PO ${poToEdit.poNumber}: ${error.message}`, 'failure', undefined, poId, oldValues, values);
             toast({
                title: "Error",
                description: "Failed to update purchase order. Please try again.",
                variant: "destructive",
            });
            console.error("Failed to update PO:", error);
        }
    }

     const handleAddNewSupplierSubmit = (values: NewSupplierFormValues) => {
        const result = addSupplierToStore(values.name.trim());
        if (result.success) {
            form.setValue('supplier', values.name.trim());
            toast({ title: "Supplier Added", description: `"${values.name.trim()}" has been added.` });
            setIsAddSupplierDialogOpen(false);
            newSupplierForm.reset({ name: "" });
        } else {
             newSupplierForm.setError("name", { type: "manual", message: result.message || "Failed to add supplier."});
        }
    };

    const handleAddNewUnit = (index: number) => {
        if (!newUnitName.trim()) {
          setUnitErrorMessage("Unit name cannot be empty.");
          return;
        }
        const result = addUnitToStore(newUnitName.trim());
        if (result.success) {
          form.setValue(`items.${index}.unit`, newUnitName.trim());
          toast({ title: "Unit Added", description: `"${newUnitName.trim()}" has been added.` });
          setIsAddUnitDialogOpen(prev => ({...prev, [index]: false}));
          setNewUnitName('');
          setUnitErrorMessage('');
        } else {
          setUnitErrorMessage(result.message || 'Failed to add unit.');
        }
      };


    if (!poToEdit && poId) {
        return <div className="flex justify-center items-center h-64"><p className="text-muted-foreground">Loading PO details...</p></div>;
    }

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" className="h-7 w-7" asChild>
          <Link href="/purchase-orders">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back to Purchase Orders</span>
          </Link>
        </Button>
        <h1 className="text-2xl sm:text-3xl font-bold">Edit Purchase Order {poToEdit?.poNumber}</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Order Details</CardTitle>
          <CardDescription>Modify the order details. Current status: {poToEdit?.status}</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                 <FormField
                    control={form.control}
                    name="supplier"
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
                                <SelectItem value="NO_SUPPLIERS_PLACEHOLDER" disabled>No suppliers available - add one</SelectItem>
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
                  <div key={field.id} className="grid grid-cols-1 sm:grid-cols-12 items-start gap-4 p-4 border rounded-md bg-muted/30">
                     {/* Item Name / Combobox */}
                    <FormField
                      control={form.control}
                      name={`items.${index}.itemName`}
                      render={({ field: itemNameField }) => (
                        <FormItem className="sm:col-span-12 md:col-span-4">
                           {index === 0 && <FormLabel className="sm:hidden md:block">Item</FormLabel>}
                            <Popover open={openComboboxIndex === index} onOpenChange={(isOpen) => setOpenComboboxIndex(isOpen ? index : null)}>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <Button
                                    variant="outline"
                                    role="combobox"
                                    className={cn(
                                      "w-full justify-between",
                                      !itemNameField.value && "text-muted-foreground"
                                    )}
                                  >
                                    {itemNameField.value
                                      ? comboboxItems.find(
                                          (item) => item.name === itemNameField.value
                                        )?.name || itemNameField.value 
                                      : "Select or type item name"}
                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                  </Button>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                                <Command>
                                  <CommandInput 
                                    placeholder="Search item or type new..."
                                     onValueChange={(currentValue) => {
                                      itemNameField.onChange(currentValue);
                                      const selectedComboboxItem = comboboxItems.find(
                                        (cbItem) => cbItem.name.toLowerCase() === currentValue.toLowerCase()
                                      );
                                      if (selectedComboboxItem && !selectedComboboxItem.isNew && selectedComboboxItem.id) {
                                        form.setValue(`items.${index}.itemId`, selectedComboboxItem.id);
                                        form.setValue(`items.${index}.unit`, selectedComboboxItem.unit || "");
                                      } else if (selectedComboboxItem && selectedComboboxItem.isNew) {
                                        form.setValue(`items.${index}.itemId`, undefined);
                                        form.setValue(`items.${index}.unit`, selectedComboboxItem.unit || "");
                                      } else {
                                        form.setValue(`items.${index}.itemId`, undefined);
                                        form.setValue(`items.${index}.unit`, ""); 
                                      }
                                    }}
                                  />
                                  <CommandList>
                                    <CommandEmpty>No item found. Type to add as new.</CommandEmpty>
                                    <CommandGroup>
                                      {comboboxItems.map((item) => (
                                        <CommandItem
                                          value={item.name}
                                          key={item.id || item.name}
                                          onSelect={() => {
                                            form.setValue(`items.${index}.itemName`, item.name);
                                            if (!item.isNew && item.id) {
                                              form.setValue(`items.${index}.itemId`, item.id);
                                              form.setValue(`items.${index}.unit`, item.unit || "");
                                            } else {
                                              form.setValue(`items.${index}.itemId`, undefined);
                                              form.setValue(`items.${index}.unit`, item.unit || "");
                                            }
                                            setOpenComboboxIndex(null);
                                          }}
                                        >
                                          <Check
                                            className={cn(
                                              "mr-2 h-4 w-4",
                                              (form.getValues(`items.${index}.itemId`) === item.id && item.id) || 
                                              (form.getValues(`items.${index}.itemName`) === item.name)
                                                ? "opacity-100"
                                                : "opacity-0"
                                            )}
                                          />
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
                    {/* Description */}
                    <FormField
                        control={form.control}
                        name={`items.${index}.description`}
                        render={({ field: descField }) => (
                            <FormItem className="sm:col-span-6 md:col-span-3">
                                {index === 0 && <FormLabel className="sm:hidden md:block">Description</FormLabel>}
                                <FormControl>
                                    <Input placeholder="Optional item description" {...descField} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    {/* Unit Field */}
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
                                        setIsAddUnitDialogOpen(prev => ({...prev, [index]: true}));
                                        } else {
                                        unitField.onChange(value);
                                        }
                                    }} 
                                    value={unitField.value || ""}
                                    >
                                    <FormControl>
                                        <SelectTrigger>
                                        <SelectValue placeholder="Unit" />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent position="popper">
                                        <SelectGroup>
                                        {units.map((unit) => (
                                            <SelectItem key={unit} value={unit}>{unit}</SelectItem>
                                        ))}
                                        </SelectGroup>
                                        <SelectGroup>
                                            <SelectItem value="__ADD_NEW_UNIT__" className="font-semibold text-primary">
                                                + Add New Unit
                                            </SelectItem>
                                        </SelectGroup>
                                        {units.length === 0 && !form.getValues(`items.${index}.itemId`) && (
                                            <SelectItem value="NO_UNITS_PLACEHOLDER_EDIT" disabled>No units - add one</SelectItem>
                                        )}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    {/* Quantity */}
                    <FormField
                      control={form.control}
                      name={`items.${index}.quantity`}
                      render={({ field: quantityField }) => (
                        <FormItem className="sm:col-span-2 md:col-span-1">
                         {index === 0 && <FormLabel className="sm:hidden md:block">Qty</FormLabel>}
                          <FormControl>
                            <Input type="number" min="1" placeholder="Qty" {...quantityField} onChange={e => quantityField.onChange(parseInt(e.target.value, 10) || 0)} />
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
                            className="text-destructive hover:bg-destructive/10 mt-2 sm:mt-0 self-end"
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
                  onClick={() => append({ itemName: "", quantity: 1, description: "", unit: "" })}
                  className="mt-2"
                >
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Add Another Item
                </Button>
              </div>

                <div className="flex justify-end space-x-2 pt-4 border-t mt-4">
                    <Button type="button" variant="outline" asChild>
                        <Link href="/purchase-orders">Cancel</Link>
                    </Button>
                    <Button type="submit" disabled={form.formState.isSubmitting}>
                        {form.formState.isSubmitting ? "Saving..." : <><Save className="mr-2 h-4 w-4" /> Save Changes</>}
                    </Button>
                </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Dialog for Adding New Supplier */}
        <Dialog open={isAddSupplierDialogOpen} onOpenChange={setIsAddSupplierDialogOpen}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Add New Supplier</DialogTitle>
                    <DialogDescription>Enter the name for the new supplier.</DialogDescription>
                </DialogHeader>
                <Form {...newSupplierForm}>
                    <form onSubmit={newSupplierForm.handleSubmit(handleAddNewSupplierSubmit)} className="grid gap-4 py-4">
                        <FormField
                            control={newSupplierForm.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel htmlFor="new-supplier-name-edit" className="sr-only">Supplier Name</FormLabel>
                                    <FormControl>
                                        <Input id="new-supplier-name-edit" placeholder="e.g., Stationery World Inc." {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <DialogFooter>
                            <DialogClose asChild><Button type="button" variant="outline" onClick={() => setIsAddSupplierDialogOpen(false)}>Cancel</Button></DialogClose>
                            <Button type="submit" disabled={newSupplierForm.formState.isSubmitting}>
                                {newSupplierForm.formState.isSubmitting ? "Adding..." : "Add Supplier"}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
         {/* Dialog for Adding New Unit (reusable for each item) */}
         {fields.map((_, index) => (
            isAddUnitDialogOpen[index] && (
            <Dialog key={`add-unit-dialog-edit-${index}`} open={isAddUnitDialogOpen[index]} onOpenChange={(isOpen) => setIsAddUnitDialogOpen(prev => ({...prev, [index]: isOpen}))}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Add New Unit</DialogTitle>
                        <DialogDescription>Enter the name for the new unit of measurement.</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <Input 
                            id={`new-unit-name-edit-${index}`} 
                            value={newUnitName} 
                            onChange={(e) => {setNewUnitName(e.target.value); setUnitErrorMessage('');}} 
                            placeholder="e.g., Pieces, Box, Kilograms" 
                        />
                        {unitErrorMessage && <p className="text-sm text-destructive">{unitErrorMessage}</p>}
                    </div>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button type="button" variant="outline" onClick={() => {setIsAddUnitDialogOpen(prev => ({...prev, [index]: false})); setUnitErrorMessage(''); setNewUnitName('');}}>Cancel</Button>
                        </DialogClose>
                        <Button type="button" onClick={() => handleAddNewUnit(index)}>Add Unit</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            )
        ))}
    </div>
  );
}

