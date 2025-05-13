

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
  isEditing?: boolean; // This prop might not be actively used if form reset is mainly driven by linkedRequisition
}

export function FulfillmentForm({
  form,
  staffMembers,
  grades,
  linkedRequisition,
  isEditing = false, 
}: FulfillmentFormProps) {
  const { items: inventoryItems, getItemById } = useInventoryStore(); 

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  // Ref to store the ID of the requisition the form is currently reflecting
  const currentFormRequisitionIdRef = React.useRef<string | null | undefined>(undefined);


  React.useEffect(() => {
    const currentLinkedRequisitionId = linkedRequisition?.id;

    if (linkedRequisition) {
      // Only reset if the form is not already reflecting this specific requisition instance
      // or if the linked requisition has substantively changed (e.g. items list)
      // For simplicity, we'll reset if the ID passed is different from the one we last reset for.
      if (currentFormRequisitionIdRef.current !== currentLinkedRequisitionId) {
        const reqItemsForForm = linkedRequisition.items.map(reqItem => {
            const stockItem = getItemById(reqItem.itemId || ''); 
            const availableStock = stockItem ? stockItem.quantity : 0;
            const initialQuantity = reqItem.quantityIssued ? 
                                  Math.min(reqItem.quantityIssued, availableStock) : // Use pre-issued if available
                                  Math.min(reqItem.quantityRequested, availableStock); // Else requested, capped by stock
            return {
                itemId: reqItem.itemId || '', 
                itemName: stockItem?.name || reqItem.itemName, 
                quantityIssued: Math.max(1, initialQuantity) 
            };
        }).filter(item => item.itemId && getItemById(item.itemId)); 

        form.reset({
            recipientType: linkedRequisition.requestedBy.type,
            recipientId: linkedRequisition.requestedBy.id,
            notes: linkedRequisition.reason || '',
            items: reqItemsForForm.length > 0 ? reqItemsForForm : [{ itemId: "", quantityIssued: 1 }],
            requisitionId: linkedRequisition.id,
        });
        currentFormRequisitionIdRef.current = currentLinkedRequisitionId;
      }
    } else if (!isEditing) { 
        // If no linked requisition and not in a generic editing mode (which is not a feature here),
        // and the form was previously reflecting a requisition, reset it for impromptu.
        if (currentFormRequisitionIdRef.current !== null && currentFormRequisitionIdRef.current !== undefined) {
            form.reset({
                recipientType: "",
                recipientId: "",
                notes: "",
                items: [{ itemId: "", quantityIssued: 1 }],
                requisitionId: undefined,
            });
            currentFormRequisitionIdRef.current = null; 
        }
    }
  }, [linkedRequisition, isEditing, form, getItemById]);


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
                            disabled={!!linkedRequisition} 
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
                    disabled={fields.length <= 1 || !!linkedRequisition} 
                    className="text-destructive hover:bg-destructive/10 mt-2 sm:mt-0 shrink-0"
                    aria-label="Remove item"
                >
                    <Trash2 className="h-4 w-4" />
                </Button>
                </div>
            );
            })}
            {!linkedRequisition && ( 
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
