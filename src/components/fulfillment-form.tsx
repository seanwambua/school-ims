
'use client';

import * as React from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { useFieldArray } from "react-hook-form";
import { PlusCircle, Trash2 } from "lucide-react";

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
} from "@/components/ui/select";
import type { Item, StaffMember, Grade, Requisition } from '@/lib/types';
import type { FulfillmentFormValues } from '@/lib/schemas';
import { useInventoryStore } from '@/lib/store';

const recipientTypes = [
    { value: 'Staff', label: 'Staff Member' },
    { value: 'Grade', label: 'Grade/Class' },
];

// Define defaultImpromptuItem as a stable constant outside the component
export const defaultImpromptuItem = { itemId: "", itemName: "", quantityIssued: 1 };

// Define baseDefaultFulfillmentFormValues as a stable constant outside the component
export const baseDefaultFulfillmentFormValues: FulfillmentFormValues = {
  recipientType: "", recipientId: "", notes: "", items: [{ ...defaultImpromptuItem }], requisitionId: undefined,
};


interface FulfillmentFormProps {
  form: UseFormReturn<FulfillmentFormValues>;
  staffMembers: StaffMember[];
  grades: Grade[];
  linkedRequisition?: Requisition | null;
}


export function FulfillmentForm({
  form,
  staffMembers,
  grades,
  linkedRequisition,
}: FulfillmentFormProps) {
  const { items: inventoryItems, getItemById } = useInventoryStore();

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  // This useEffect populates the form when `linkedRequisition` changes.
  // The `key` prop on the `FulfillmentForm` in `FulfillmentPage` ensures
  // that the form re-mounts (and thus `useForm` re-initializes with `defaultValues`)
  // when `fulfillingRequisitionId` (part of the key) changes.
  // This effect handles the case where `linkedRequisition` prop might change
  // for an already mounted form (e.g., if the dialog stays open and content changes).
  React.useEffect(() => {
    if (linkedRequisition) {
        const reqItemsForForm = linkedRequisition.items.map(reqItem => {
            const stockItem = getItemById(reqItem.itemId || '');
            const availableStock = stockItem ? stockItem.quantity : 0;
            let quantityToIssue = 0;
            if (reqItem.quantityRequested > 0 && availableStock > 0) {
                 quantityToIssue = Math.min(reqItem.quantityRequested, availableStock);
            }
            return {
                itemId: reqItem.itemId || '',
                itemName: stockItem?.name || reqItem.itemName,
                quantityIssued: quantityToIssue
            };
        }).filter(item => item.itemId && getItemById(item.itemId)); // Ensure item still exists
        
        form.reset({
            recipientType: linkedRequisition.requestedBy.type,
            recipientId: linkedRequisition.requestedBy.id,
            notes: linkedRequisition.reason || '',
            items: reqItemsForForm.length > 0 ? reqItemsForForm : [{ ...defaultImpromptuItem }],
            requisitionId: linkedRequisition.id,
        });
    } else {
        // If no linkedRequisition, reset to base defaults.
        // This is important if the dialog remains open and the linkedRequisition is removed.
        // The `key` prop on FulfillmentForm in parent handles full re-mount for new impromptu.
        if (form.getValues().requisitionId) { // only reset if it was fulfilling a req before
             form.reset(baseDefaultFulfillmentFormValues);
        }
    }
  // Dependencies:
  // - linkedRequisition: The effect runs if this prop changes. Parent should memoize it.
  // - getItemById: Stable function from store.
  // - form.reset: Stable function from useForm.
  }, [linkedRequisition, getItemById, form.reset]);


  const selectedRecipientType = form.watch("recipientType");
  const isLinked = !!linkedRequisition;

  return (
    <div className="space-y-6 py-4 max-h-[70vh] overflow-y-auto pr-2">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
            control={form.control}
            name="recipientType"
            render={({ field }) => (
                <FormItem>
                <FormLabel>Fulfill To (Type) *</FormLabel>
                <Select
                    onValueChange={(value) => {
                        field.onChange(value);
                        form.setValue('recipientId', '');
                    }}
                    value={field.value ?? ''}
                    disabled={isLinked} 
                >
                    <FormControl>
                    <SelectTrigger>
                        <SelectValue placeholder="Select who is receiving items" />
                    </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                    {recipientTypes.map((type) => (
                        <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                    ))}
                    </SelectContent>
                </Select>
                <FormMessage />
                </FormItem>
            )}
            />

            <FormField
            control={form.control}
            name="recipientId"
            render={({ field }) => (
                <FormItem>
                <FormLabel>Specific {selectedRecipientType || 'Recipient'} *</FormLabel>
                <Select
                    onValueChange={field.onChange}
                    value={field.value ?? ''}
                    disabled={!selectedRecipientType || isLinked} 
                >
                    <FormControl>
                    <SelectTrigger>
                        <SelectValue placeholder={`Select the ${selectedRecipientType?.toLowerCase() || 'recipient'}`} />
                    </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                        {selectedRecipientType === 'Staff' && staffMembers.filter(s => s && typeof s.id === 'string' && s.id.trim() !== "").map((staff) => (
                            <SelectItem key={staff.id} value={staff.id}>{staff.name} ({staff.role})</SelectItem>
                        ))}
                        {selectedRecipientType === 'Grade' && grades.filter(g => g && typeof g.id === 'string' && g.id.trim() !== "").map((grade) => (
                            <SelectItem key={grade.id} value={grade.id}>{grade.name}</SelectItem>
                        ))}
                        {(!selectedRecipientType || (selectedRecipientType === 'Staff' && staffMembers.filter(s => s && typeof s.id === 'string' && s.id.trim() !== "").length === 0) || (selectedRecipientType === 'Grade' && grades.filter(g => g && typeof g.id === 'string' && g.id.trim() !== "").length === 0)) && (
                            <SelectItem value="NO_OPTIONS_PLACEHOLDER_FULFILLMENT_FORM" disabled>No {selectedRecipientType?.toLowerCase() || 'recipient'}s available</SelectItem>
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
            name="notes"
            render={({ field }) => (
            <FormItem>
                <FormLabel>Notes / Reason</FormLabel>
                <FormControl>
                <Textarea
                    placeholder="Add any relevant notes about this fulfillment (optional)"
                    className="resize-y min-h-[80px]"
                    {...field}
                    value={field.value ?? ''}
                    disabled={isLinked && !!linkedRequisition?.reason} 
                />
                </FormControl>
                <FormMessage />
            </FormItem>
            )}
        />

        <div className="space-y-4">
            <FormLabel className="text-base font-semibold">Items Fulfilled *</FormLabel>
            {form.formState.errors.items?.root && (
                <p className="text-sm font-medium text-destructive">
                    {form.formState.errors.items.root.message}
                </p>
            )}
            {fields.map((field, index) => {
            const currentItemValue = form.watch(`items.${index}.itemId`);
            const itemDetails = currentItemValue ? getItemById(currentItemValue) : null;
            const isItemStockZero = itemDetails?.quantity === 0;

            return (
                <div key={field.id} className="flex flex-col sm:flex-row items-start sm:items-end gap-4 p-4 border rounded-md bg-muted/30">
                <FormField
                    control={form.control}
                    name={`items.${index}.itemId`}
                    render={({ field: itemField }) => (
                    <FormItem className="flex-grow w-full sm:w-auto">
                        {index === 0 && <FormLabel className="sm:hidden">Item</FormLabel>}
                        <Select
                            onValueChange={itemField.onChange}
                            value={itemField.value ?? ''}
                            disabled={isLinked} 
                        >
                        <FormControl>
                            <SelectTrigger>
                            <SelectValue placeholder="Select an item" />
                            </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                            {inventoryItems.filter(i => i && typeof i.id === 'string' && i.id.trim() !== "").length > 0 ? inventoryItems.filter(i => i && typeof i.id === 'string' && i.id.trim() !== "").map((item) => (
                            <SelectItem key={item.id} value={item.id}>
                                {item.name} ({item.unit}) - Stock: {item.quantity}
                            </SelectItem>
                            )) : <SelectItem value="NO_ITEMS_PLACEHOLDER_FULFILLMENT_FORM" disabled>No items in inventory</SelectItem>}
                        </SelectContent>
                        </Select>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name={`items.${index}.quantityIssued`}
                    render={({ field: quantityField }) => (
                        <FormItem className="w-full sm:w-24 shrink-0">
                            {index === 0 && <FormLabel className="sm:hidden">Quantity</FormLabel>}
                            <FormControl>
                                <Input
                                    type="number"
                                    min="0" 
                                    max={itemDetails ? itemDetails.quantity : undefined}
                                    placeholder="Qty"
                                    {...quantityField}
                                    value={quantityField.value} 
                                    onChange={e => {
                                        const val = parseInt(e.target.value, 10);
                                        quantityField.onChange(isNaN(val) || val < 0 ? 0 : val);
                                    }}
                                    disabled={isItemStockZero}
                                />
                            </FormControl>
                            {itemDetails && itemDetails.quantity === 0 && (
                                <FormDescription className="text-destructive">No stock</FormDescription>
                            )}
                             {itemDetails && itemDetails.quantity > 0 && Number(quantityField.value) > itemDetails.quantity && (
                                <FormDescription className="text-destructive">Max: {itemDetails.quantity}</FormDescription>
                            )}
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => remove(index)}
                    disabled={fields.length <= 1 || isLinked} 
                    className="text-destructive hover:bg-destructive/10 mt-2 sm:mt-0 shrink-0"
                    aria-label="Remove item"
                >
                    <Trash2 className="h-4 w-4" />
                </Button>
                </div>
            );
            })}
            {!isLinked && ( 
                <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => append(defaultImpromptuItem)}
                className="mt-2"
                >
                <PlusCircle className="mr-2 h-4 w-4" />
                Add Another Item
                </Button>
            )}
        </div>
    </div>
  );
}

