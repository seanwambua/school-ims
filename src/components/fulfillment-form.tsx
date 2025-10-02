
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
import type { Item, StaffMember, Grade, Requisition, FulfillmentItem as FulfillmentItemType } from '@/lib/types';
import type { FulfillmentFormValues } from '@/lib/schemas';
import { useInventoryStore, useFulfillmentStore, useSettingsStore } from '@/lib/store';
import { getDisplayValue } from '@/lib/utils';
// import { Badge } from '@/components/ui/badge'; // Not used in this component directly

const recipientTypes = [
    { value: 'Staff', label: 'Staff Member' },
    { value: 'Grade', label: 'Grade/Class' },
];

export const defaultImpromptuItem = { itemId: "", itemName: "", quantityIssued: 1, _maxIssuable:0, _requested:0, _alreadyIssued:0, _stock:0 };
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
  const { staffMembers: allStaff } = useSettingsStore(); // Use for name lookup
  const { grades: allGrades } = useSettingsStore(); // Use for name lookup
  const { fulfillments: allFulfillments } = useFulfillmentStore();

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  const reqItemsForForm = React.useMemo(() => {
    if (!linkedRequisition) return null;

    const existingFulfillmentsForReq = allFulfillments.filter(f => f.requisitionId === linkedRequisition.id);

    return linkedRequisition.items.map(reqItem => {
        const stockItem = getItemById(reqItem.inventoryItemId || '') || inventoryItems.find(inv => inv.name === reqItem.itemName && !reqItem.inventoryItemId);
        const availableStock = stockItem ? stockItem.quantity : 0;
        
        const alreadyIssuedForThisItem = existingFulfillmentsForReq // This is Fulfillment[]
            .flatMap(ful => ful.items) // This gives FulfillmentItemType[]
            .filter(fi => { // fi is FulfillmentItemType
                if (reqItem.inventoryItemId) { // reqItem is RequisitionItem from the linkedRequisition
                    return fi.inventoryItemId === reqItem.inventoryItemId;
                }
                // Otherwise, if the requisition item was a new item (no ID), match by name
                return fi.itemName === reqItem.itemName;
            })
            .reduce((sum, fi) => sum + fi.quantityIssued, 0);
        
        const remainingRequested = Math.max(0, reqItem.quantityRequested - alreadyIssuedForThisItem);
        let quantityToIssueDefault = 0;
        if (remainingRequested > 0 && availableStock > 0) {
             quantityToIssueDefault = Math.min(remainingRequested, availableStock);
        }

        return {
            itemId: stockItem?.id || reqItem.inventoryItemId || '', // Prioritize stockItem ID if resolved
            itemName: stockItem?.name || reqItem.itemName,
            quantityIssued: quantityToIssueDefault,
            _maxIssuable: Math.min(availableStock, remainingRequested), // Max that *can* be issued now
            _requested: reqItem.quantityRequested,
            _alreadyIssued: alreadyIssuedForThisItem,
            _stock: availableStock
        };
    }).filter(item => (item.itemId && getItemById(item.itemId)) || (!item.itemId && item.itemName)); // Allow items identified by name (new in req) or existing by ID
  }, [linkedRequisition, allFulfillments, getItemById, inventoryItems]);


  React.useEffect(() => {
    if (linkedRequisition && reqItemsForForm) {
        form.setValue('recipientType', linkedRequisition.requestedByType, { shouldValidate: true });
        form.setValue('recipientId', linkedRequisition.requestedByStaffId || linkedRequisition.requestedByGradeId || "", { shouldValidate: true });
        form.setValue('notes', linkedRequisition.reason || '', { shouldValidate: true }); 
        form.setValue('requisitionId', linkedRequisition.id, { shouldValidate: true });
        
        form.setValue('items', reqItemsForForm.length > 0 ? reqItemsForForm : [{ ...defaultImpromptuItem }], { shouldValidate: true });
    } else if (!linkedRequisition) {
        const currentFormValues = form.getValues();
        if (currentFormValues.requisitionId || !currentFormValues.recipientType) { 
             form.reset(baseDefaultFulfillmentFormValues);
        }
    }
  }, [linkedRequisition, reqItemsForForm, form]);

  const getLinkedRequisitionerName = () => {
    if (!linkedRequisition) return 'N/A';
    if (linkedRequisition.requestedByType === 'Staff') {
      const staff = allStaff.find(s => s.id === linkedRequisition.requestedByStaffId);
      return getDisplayValue(staff?.name);
    }
    if (linkedRequisition.requestedByType === 'Grade') {
      const grade = allGrades.find(g => g.id === linkedRequisition.requestedByGradeId);
      return getDisplayValue(grade?.name);
    }
    return 'Unknown';
  };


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
                        {linkedRequisition.requestedByType}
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
                <FormLabel>Specific {isLinked && linkedRequisition ? linkedRequisition.requestedByType : (selectedRecipientType || 'Recipient')} *</FormLabel>
                 {isLinked && linkedRequisition ? (
                    <p className="text-sm p-2 h-10 flex items-center rounded-md border border-input bg-muted">
                        {getLinkedRequisitionerName()}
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
                    disabled={isLinked && !!linkedRequisition?.reason && linkedRequisition.reason.trim() !== ''} 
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
                const currentItemName = form.watch(`items.${index}.itemName`);
                const itemDetails = currentItemValue ? getItemById(currentItemValue) : inventoryItems.find(i => i.name === currentItemName);
                const formItemData = form.watch(`items.${index}`); 

                const maxIssuableForThisInstance = formItemData?._maxIssuable ?? (itemDetails ? itemDetails.quantity : 0);
                const requestedQty = formItemData?._requested ?? 0;
                const alreadyIssuedQty = formItemData?._alreadyIssued ?? 0;
                const stockQty = formItemData?._stock ?? (itemDetails ? itemDetails.quantity : 0);
                const isStockZeroAndNotLinked = stockQty === 0 && !isLinked; // Only disable if impromptu and stock is zero
                const isFullyIssuedForReq = isLinked && requestedQty > 0 && (alreadyIssuedQty >= requestedQty);


            return (
                <div key={field.id} className="flex flex-col gap-3 p-4 border rounded-md bg-muted/30">
                    <FormField
                        control={form.control}
                        name={`items.${index}.itemId`}
                        render={({ field: itemField }) => (
                        <FormItem className="flex-grow">
                            <FormLabel>Item {isLinked ? `(Requested: ${requestedQty}, Issued: ${alreadyIssuedQty}, Stock: ${stockQty})` : `(Stock: ${stockQty})`}</FormLabel>
                             {isLinked ? (
                                <p className="text-sm p-2 h-10 flex items-center rounded-md border border-input bg-muted">
                                    {formItemData?.itemName || 'N/A'}
                                </p>
                             ) : (
                                <Select
                                    onValueChange={(value) => {
                                        const selectedInvItem = getItemById(value);
                                        itemField.onChange(value);
                                        form.setValue(`items.${index}.itemName`, selectedInvItem?.name || '');
                                        form.setValue(`items.${index}._stock`, selectedInvItem?.quantity || 0);
                                        form.setValue(`items.${index}._maxIssuable`, selectedInvItem?.quantity || 0);
                                        form.setValue(`items.${index}.quantityIssued`, Math.min(form.getValues(`items.${index}.quantityIssued`), selectedInvItem?.quantity || 0));
                                    }}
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
                                <FormLabel>Quantity to Issue</FormLabel>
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
                                        disabled={isStockZeroAndNotLinked || isFullyIssuedForReq} 
                                    />
                                </FormControl>
                                {(isStockZeroAndNotLinked || isFullyIssuedForReq) && (
                                    <FormDescription className="text-destructive">
                                        {isFullyIssuedForReq ? 'Item fully issued for this requisition.' : 'No stock for this item.'}
                                    </FormDescription>
                                )}
                                {stockQty > 0 && !isFullyIssuedForReq && Number(quantityField.value) > maxIssuableForThisInstance && (
                                    <FormDescription className="text-destructive">Max issuable: {maxIssuableForThisInstance}</FormDescription>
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
                onClick={() => append({...defaultImpromptuItem })}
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
