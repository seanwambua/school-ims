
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
import type { IssuanceFormValues } from '@/lib/schemas';
import { useInventoryStore } from '@/lib/store'; // To get item details and stock levels

const recipientTypes = [
    { value: 'Staff', label: 'Staff Member' },
    { value: 'Grade', label: 'Grade/Class' },
];

interface IssuanceFormProps {
  form: UseFormReturn<IssuanceFormValues>;
  // inventoryItems: Item[]; // Will be fetched from store inside
  staffMembers: StaffMember[];
  grades: Grade[];
  linkedRequisition?: Requisition | null; // Optional linked requisition for pre-filling
  isEditing?: boolean; // Not typically used for issuance, but good for consistency
}

export function IssuanceForm({
  form,
  staffMembers,
  grades,
  linkedRequisition,
  isEditing = false, // Issuances are usually new, not edited, but kept for pattern
}: IssuanceFormProps) {
  const { items: inventoryItems } = useInventoryStore(); // Fetch inventory items from store

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  React.useEffect(() => {
    if (linkedRequisition) {
        form.reset({
            recipientType: linkedRequisition.requestedBy.type,
            recipientId: linkedRequisition.requestedBy.id,
            notes: linkedRequisition.reason || '',
            items: linkedRequisition.items.map(item => ({
                itemId: item.itemId,
                quantityIssued: Math.min(
                    item.quantityRequested,
                    inventoryItems.find(invItem => invItem.id === item.itemId)?.quantity || 0
                ) || 1,
            })),
            requisitionId: linkedRequisition.id,
        });
    } else if (!isEditing) { // Reset for new impromptu if no requisition and not editing
        form.reset({
            recipientType: "",
            recipientId: "",
            notes: "",
            items: [{ itemId: "", quantityIssued: 1 }],
            requisitionId: undefined,
        });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkedRequisition, inventoryItems, isEditing]); // form removed due to form.reset


  const selectedRecipientType = form.watch("recipientType");

  return (
    <div className="space-y-6 py-4 max-h-[70vh] overflow-y-auto pr-2">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
            control={form.control}
            name="recipientType"
            render={({ field }) => (
                <FormItem>
                <FormLabel>Issued To (Type) *</FormLabel>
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
                        <SelectValue placeholder="Select who is receiving the items" />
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
                        {selectedRecipientType === 'Staff' && staffMembers.map((staff) => (
                            <SelectItem key={staff.id} value={staff.id}>{staff.name} ({staff.role})</SelectItem>
                        ))}
                        {selectedRecipientType === 'Grade' && grades.map((grade) => (
                            <SelectItem key={grade.id} value={grade.id}>{grade.name}</SelectItem>
                        ))}
                        {(!selectedRecipientType || (selectedRecipientType === 'Staff' && staffMembers.length === 0) || (selectedRecipientType === 'Grade' && grades.length === 0)) && (
                            <SelectItem value="NO_OPTIONS_PLACEHOLDER_ISSUE_FORM" disabled>No {selectedRecipientType?.toLowerCase() || 'recipient'}s available</SelectItem>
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
                    placeholder="Add any relevant notes about this issuance (optional)"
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
            <FormLabel className="text-base font-semibold">Items Issued *</FormLabel>
            {form.formState.errors.items?.root && (
                <p className="text-sm font-medium text-destructive">
                    {form.formState.errors.items.root.message}
                </p>
            )}
            {fields.map((field, index) => {
            const selectedItemInfo = inventoryItems.find(i => i.id === form.watch(`items.${index}.itemId`));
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
                            disabled={!!linkedRequisition && !!itemField.value} // Disable if from requisition and item already set
                        >
                        <FormControl>
                            <SelectTrigger>
                            <SelectValue placeholder="Select an item" />
                            </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                            {inventoryItems.length > 0 ? inventoryItems.map((item) => (
                            <SelectItem key={item.id} value={item.id}>
                                {item.name} ({item.unit}) - Stock: {item.quantity}
                            </SelectItem>
                            )) : <SelectItem value="NO_ITEMS_PLACEHOLDER_ISSUE_FORM" disabled>No items in inventory</SelectItem>}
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
                    disabled={fields.length <= 1 || (!!linkedRequisition && fields.length === 1)} // Prevent removing all items if fulfilling requisition
                    className="text-destructive hover:bg-destructive/10 mt-2 sm:mt-0 shrink-0"
                    aria-label="Remove item"
                >
                    <Trash2 className="h-4 w-4" />
                </Button>
                </div>
            );
            })}
            {(!linkedRequisition || fields.length === 0 ) && ( // Allow adding more items if impromptu or if requisition has no items (edge case)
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
