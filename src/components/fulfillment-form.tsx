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
import type { Item, StaffMember, Grade, Requisition, Fulfillment } from '@/lib/types';
import type { FulfillmentFormValues } from '@/lib/schemas';
import { useInventoryStore, useFulfillmentStore } from '@/lib/store';
import { Badge } from '@/components/ui/badge';

const recipientTypes = [
    { value: 'Staff', label: 'Staff Member' },
    { value: 'Grade', label: 'Grade/Class' },
];

export const defaultImpromptuItem = { itemId: "", itemName: "", quantityIssued: 1 };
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
  const { fulfillments: allFulfillments } = useFulfillmentStore();

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  // Memoize the calculation of reqItemsForForm to avoid re-calculating on every render
  // if linkedRequisition or allFulfillments haven't changed in a meaningful way for this calculation.
  const reqItemsForForm = React.useMemo(() => {
    if (!linkedRequisition) return null;

    const existingFulfillmentsForReq = allFulfillments.filter(f => f.requisitionId === linkedRequisition.id);

    return linkedRequisition.items.map(reqItem => {
        const stockItem = getItemById(reqItem.itemId || '');
        const availableStock = stockItem ? stockItem.quantity : 0;
        
        const alreadyIssuedForThisItem = existingFulfillmentsForReq
            .filter(f => f.itemId === (reqItem.itemId || stockItem?.id))
            .reduce((sum, f) => sum + f.quantityIssued, 0);
        
        const remainingRequested = Math.max(0, reqItem.quantityRequested - alreadyIssuedForThisItem);
        
        let quantityToIssue = 0;
        if (remainingRequested > 0 && availableStock > 0) {
             quantityToIssue = Math.min(remainingRequested, availableStock);
        }

        return {
            itemId: reqItem.itemId || stockItem?.id || '',
            itemName: stockItem?.name || reqItem.itemName,
            quantityIssued: quantityToIssue,
            _maxIssuable: Math.min(availableStock, remainingRequested),
            _requested: reqItem.quantityRequested,
            _alreadyIssued: alreadyIssuedForThisItem,
            _stock: availableStock
        };
    }).filter(item => item.itemId && getItemById(item.itemId));
  }, [linkedRequisition, allFulfillments, getItemById]);


  React.useEffect(() => {
    if (linkedRequisition && reqItemsForForm) {
        form.setValue('recipientType', linkedRequisition.requestedBy.type, { shouldValidate: true });
        form.setValue('recipientId', linkedRequisition.requestedBy.id, { shouldValidate: true });
        form.setValue('notes', linkedRequisition.reason || '', { shouldValidate: true }); 
        form.setValue('requisitionId', linkedRequisition.id, { shouldValidate: true });
        
        form.setValue('items', reqItemsForForm.length > 0 ? reqItemsForForm : [{ ...defaultImpromptuItem, _maxIssuable:0, _requested:0, _alreadyIssued:0, _stock:0 }], { shouldValidate: true });
    } else if (!linkedRequisition) {
        // Only reset if the form was previously for a requisition or if critical fields are missing
        const currentFormValues = form.getValues();
        if (currentFormValues.requisitionId || !currentFormValues.recipientType) { 
             form.reset(baseDefaultFulfillmentFormValues);
        }
    }
  // Dependencies: `linkedRequisition` (prop) and `reqItemsForForm` (memoized value).
  // `form` (from useForm) is stable.
  }, [linkedRequisition, reqItemsForForm, form]);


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
                {isLinked && linkedRequisition ? (
                    <p className="text-sm p-2 h-10 flex items-center rounded-md border border-input bg-muted">
                        {linkedRequisition.requestedBy.type}
                    </p>
                ) : (
                    <Select
                        onValueChange={(value) => {
                            field.onChange(value);
                            form.setValue('recipientId', '', { shouldValidate: true });
                        }}
                        value={field.value ?? ''}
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
                )}
                <FormMessage />
                </FormItem>
            )}
            />

            <FormField
            control={form.control}
            name="recipientId"
            render={({ field }) => (
                <FormItem>
                <FormLabel>Specific {isLinked && linkedRequisition ? linkedRequisition.requestedBy.type : (selectedRecipientType || 'Recipient')} *</FormLabel>
                 {isLinked && linkedRequisition ? (
                    <p className="text-sm p-2 h-10 flex items-center rounded-md border border-input bg-muted">
                        {linkedRequisition.requestedBy.name}
                    </p>
                 ) : (
                    <Select
                        onValueChange={field.onChange}
                        value={field.value ?? ''}
                        disabled={!selectedRecipientType} 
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
                 )}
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
                const formItemData = form.watch(`items.${index}`); 

                const maxIssuableForThisInstance = formItemData?._maxIssuable ?? (itemDetails ? itemDetails.quantity : 0);
                const requestedQty = formItemData?._requested ?? 0;
                const alreadyIssuedQty = formItemData?._alreadyIssued ?? 0;
                const stockQty = formItemData?._stock ?? (itemDetails ? itemDetails.quantity : 0);
                const isStockZero = stockQty === 0;

            return (
                <div key={field.id} className="flex flex-col gap-3 p-4 border rounded-md bg-muted/30">
                    <FormField
                        control={form.control}
                        name={`items.${index}.itemId`}
                        render={({ field: itemField }) => (
                        <FormItem className="flex-grow">
                            <FormLabel>Item {isLinked ? `(Requested: ${requestedQty}, Issued: ${alreadyIssuedQty})` : ''}</FormLabel>
                             {isLinked ? (
                                <p className="text-sm p-2 h-10 flex items-center rounded-md border border-input bg-muted">
                                    {getItemById(itemField.value)?.name || itemField.value} (Stock: {stockQty})
                                </p>
                             ) : (
                                <Select
                                    onValueChange={itemField.onChange}
                                    value={itemField.value ?? ''}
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
                             )}
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name={`items.${index}.quantityIssued`}
                        render={({ field: quantityField }) => (
                            <FormItem className="w-full sm:w-auto">
                                <FormLabel>Quantity to Issue (Stock: {stockQty})</FormLabel>
                                <FormControl>
                                    <Input
                                        type="number"
                                        min="0" 
                                        max={maxIssuableForThisInstance}
                                        placeholder="Qty"
                                        {...quantityField}
                                        value={quantityField.value} 
                                        onChange={e => {
                                            const val = parseInt(e.target.value, 10);
                                            const limitedVal = Math.min(val, maxIssuableForThisInstance);
                                            quantityField.onChange(isNaN(limitedVal) || limitedVal < 0 ? 0 : limitedVal);
                                        }}
                                        disabled={isStockZero && !isLinked} 
                                    />
                                </FormControl>
                                {isStockZero && !isLinked && (
                                    <FormDescription className="text-destructive">No stock for this item.</FormDescription>
                                )}
                                {stockQty > 0 && Number(quantityField.value) > maxIssuableForThisInstance && (
                                    <FormDescription className="text-destructive">Max: {maxIssuableForThisInstance}</FormDescription>
                                )}
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                {(!isLinked || fields.length > 1) && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => remove(index)}
                        disabled={fields.length <= 1 && !isLinked} 
                        className="text-destructive hover:bg-destructive/10 shrink-0 self-end"
                        aria-label="Remove item"
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                )}
                </div>
            );
            })}
            {!isLinked && ( 
                <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => append({...defaultImpromptuItem, _maxIssuable:0, _requested:0, _alreadyIssued:0, _stock:0 })}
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

