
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

interface FulfillmentFormProps {
  form: UseFormReturn<FulfillmentFormValues>;
  staffMembers: StaffMember[];
  grades: Grade[];
  linkedRequisition?: Requisition | null; 
  isEditing?: boolean;
}

export function FulfillmentForm({
  form,
  staffMembers,
  grades,
  linkedRequisition,
  isEditing = false, 
}: FulfillmentFormProps) {
  const { items: inventoryItems, getItemById } = useInventoryStore(); 

  const { fields, append, remove, replace } = useFieldArray({
    control: form.control,
    name: "items",
  });

  React.useEffect(() => {
    if (linkedRequisition) {
        const reqItemsForForm = linkedRequisition.items.map(reqItem => {
            const stockItem = getItemById(reqItem.itemId || ''); // Prioritize itemId
            const availableStock = stockItem ? stockItem.quantity : 0;
            // If quantityIssued was on reqItem (for partially issued), use that as a base
            // Otherwise, start with requested quantity, capped by available stock.
            const initialQuantity = reqItem.quantityIssued ? 
                                  Math.min(reqItem.quantityIssued, availableStock) :
                                  Math.min(reqItem.quantityRequested, availableStock);
            return {
                itemId: reqItem.itemId || '', // If no itemId, it means it was a new item on requisition
                itemName: stockItem?.name || reqItem.itemName, // For display or if it was a new item
                quantityIssued: Math.max(1, initialQuantity) // Ensure at least 1 if available
            };
        }).filter(item => item.itemId && getItemById(item.itemId)); // Only include items that exist in inventory

        form.reset({
            recipientType: linkedRequisition.requestedBy.type,
            recipientId: linkedRequisition.requestedBy.id,
            notes: linkedRequisition.reason || '',
            items: reqItemsForForm.length > 0 ? reqItemsForForm : [{ itemId: "", quantityIssued: 1 }],
            requisitionId: linkedRequisition.id,
        });
    } else if (!isEditing) { 
        form.reset({
            recipientType: "",
            recipientId: "",
            notes: "",
            items: [{ itemId: "", quantityIssued: 1 }],
            requisitionId: undefined,
        });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkedRequisition, isEditing, form.reset, getItemById]); // Added getItemById


  const selectedRecipientType = form.watch("recipientType");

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
                    disabled={!!linkedRequisition}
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
                    disabled={!selectedRecipientType || !!linkedRequisition}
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
            const currentItemId = form.watch(`items.${index}.itemId`);
            const selectedItemInfo = currentItemId ? getItemById(currentItemId) : null;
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
                            disabled={!!linkedRequisition} // Disable if linked to a requisition, items are pre-filled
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
                        <Input type="number" min="1" max={selectedItemInfo?.quantity} placeholder="Qty" {...quantityField} onChange={e => quantityField.onChange(parseInt(e.target.value, 10) || 0)} />
                        </FormControl>
                        {selectedItemInfo && Number(quantityField.value) > selectedItemInfo.quantity && (
                        <FormDescription className="text-destructive">Max available: {selectedItemInfo.quantity}</FormDescription>
                        )}
                        {Number(quantityField.value) <= 0 && ( 
                        <FormDescription className="text-destructive">Min: 1</FormDescription>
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
                    disabled={fields.length <= 1 || !!linkedRequisition} // Disable if linked and only one item (which would be from req)
                    className="text-destructive hover:bg-destructive/10 mt-2 sm:mt-0 shrink-0"
                    aria-label="Remove item"
                >
                    <Trash2 className="h-4 w-4" />
                </Button>
                </div>
            );
            })}
            {!linkedRequisition && ( // Only allow adding more items if it's an impromptu fulfillment
                <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => append({ itemId: "", quantityIssued: 1 })}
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
