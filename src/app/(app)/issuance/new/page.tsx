
'use client';

import * as React from 'react';
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm } from "react-hook-form";
import Link from "next/link";
import { ArrowLeft, PlusCircle, Trash2 } from "lucide-react";
import { useRouter, useSearchParams } from 'next/navigation';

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
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useInventoryStore, useSettingsStore, useIssuanceStore, useRequisitionStore } from '@/lib/store';
import type { Item, StaffMember, Grade } from '@/lib/types';
import { issuanceFormSchema, type IssuanceFormValues } from '@/lib/schemas';
import { logAuditEvent } from '@/lib/audit-logger';

const recipientTypes = [
    { value: 'Staff', label: 'Staff Member' },
    { value: 'Grade', label: 'Grade/Class' },
];


export default function NewIssuancePage() {
    const { toast } = useToast();
    const router = useRouter();
    const searchParams = useSearchParams();
    const requisitionIdFromQuery = searchParams.get('requisitionId');

    const { items: inventoryItems, updateItem: updateInventoryItem, getItemById } = useInventoryStore();
    const { staffMembers, grades } = useSettingsStore();
    const { addIssue } = useIssuanceStore();
    const { getRequisitionById, updateRequisitionStatus } = useRequisitionStore();

    const form = useForm<IssuanceFormValues>({
        resolver: zodResolver(issuanceFormSchema),
        defaultValues: {
          recipientType: "",
          recipientId: "",
          notes: "",
          items: [{ itemId: "", quantityIssued: 1 }],
          requisitionId: requisitionIdFromQuery || undefined,
        },
    });

    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: "items",
    });

    React.useEffect(() => {
        if (requisitionIdFromQuery) {
            const requisition = getRequisitionById(requisitionIdFromQuery);
            if (requisition) {
                form.reset({ 
                    recipientType: requisition.requestedBy.type,
                    recipientId: requisition.requestedBy.id,
                    notes: requisition.reason || '',
                    items: requisition.items.map(item => ({
                        itemId: item.itemId,
                        quantityIssued: Math.min(
                            item.quantityRequested,
                            inventoryItems.find(invItem => invItem.id === item.itemId)?.quantity || 0 // Default to 0 if no stock, then || 1 handles if both are 0
                        ) || 1, // Ensure quantity is at least 1 if possible, validation will catch 0 stock
                    })),
                    requisitionId: requisitionIdFromQuery,
                });
                 logAuditEvent('LOAD_ISSUANCE_FORM_WITH_REQUISITION', `Loaded issuance form for requisition ${requisition.requisitionNumber}`, 'info', undefined, requisitionIdFromQuery);
            } else {
                 logAuditEvent('LOAD_ISSUANCE_FORM_WITH_REQUISITION_FAILURE', `Requisition not found for ID: ${requisitionIdFromQuery}`, 'failure', undefined, requisitionIdFromQuery);
                 toast({
                    title: "Requisition Not Found",
                    description: `Could not find requisition with ID: ${requisitionIdFromQuery}. Please check the ID or create an impromptu issuance.`,
                    variant: "destructive",
                    duration: 7000,
                 });
                 // Reset to impromptu if specific requisition not found
                 form.reset({
                    recipientType: "",
                    recipientId: "",
                    notes: "",
                    items: [{ itemId: "", quantityIssued: 1 }],
                    requisitionId: undefined,
                 });
            }
        } else {
            form.reset({ 
                recipientType: "",
                recipientId: "",
                notes: "",
                items: [{ itemId: "", quantityIssued: 1 }],
                requisitionId: undefined,
            })
            logAuditEvent('LOAD_IMPROMPTU_ISSUANCE_FORM', 'Loaded new impromptu issuance form.', 'info');
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [requisitionIdFromQuery, getRequisitionById, inventoryItems, toast]); // form removed to prevent re-triggering on its own reset
    // Adding form to dependencies of React.useEffect can cause infinite loops if not handled carefully. 
    // Since form.reset is called inside, it should only run when requisitionIdFromQuery changes.

    const selectedRecipientType = form.watch("recipientType");

    function onSubmit(values: IssuanceFormValues) {
        const issuedTo = selectedRecipientType === 'Staff'
            ? staffMembers.find(s => s.id === values.recipientId)
            : grades.find(g => g.id === values.recipientId);

        if (!issuedTo) {
            logAuditEvent('CREATE_ISSUANCE_FAILURE', `Invalid recipient: Type - ${values.recipientType}, ID - ${values.recipientId}`, 'failure', undefined, undefined, undefined, values);
            toast({ title: "Error", description: "Invalid recipient selected.", variant: "destructive" });
            return;
        }

        for (const issuedItem of values.items) {
            const stockItem = getItemById(issuedItem.itemId);
            if (!stockItem || stockItem.quantity < issuedItem.quantityIssued) {
                logAuditEvent('CREATE_ISSUANCE_FAILURE', `Insufficient stock for item ID ${issuedItem.itemId}. Required: ${issuedItem.quantityIssued}, Available: ${stockItem?.quantity || 0}`, 'failure', undefined, issuedItem.itemId, undefined, values);
                toast({
                    title: "Insufficient Stock",
                    description: `Not enough stock for "${stockItem?.name || issuedItem.itemId}". Available: ${stockItem?.quantity || 0}. Quantity requested: ${issuedItem.quantityIssued}`,
                    variant: "destructive",
                });
                return;
            }
        }

        try {
            const issuedItemsDetails: any[] = [];
            values.items.forEach(issuedItem => {
                 const stockItem = getItemById(issuedItem.itemId); 
                 if (stockItem) {
                    const newIssue = addIssue({
                        itemId: issuedItem.itemId,
                        itemName: stockItem.name,
                        quantityIssued: issuedItem.quantityIssued,
                        issuedTo: {
                            id: issuedTo.id,
                            name: issuedTo.name,
                            type: selectedRecipientType as 'Staff' | 'Grade',
                        },
                        issuedBy: "staff-current-user-mock", // TODO: Replace with actual user
                        type: values.requisitionId ? 'Requisition' : 'Impromptu',
                        requisitionId: values.requisitionId,
                        notes: values.notes,
                    });
                    issuedItemsDetails.push({itemId: newIssue.itemId, itemName: newIssue.itemName, quantity: newIssue.quantityIssued});

                    updateInventoryItem(stockItem.id, { // Pass ID and partial updates
                        quantity: stockItem.quantity - issuedItem.quantityIssued,
                    });
                 }
            });

            if (values.requisitionId) {
                const requisition = getRequisitionById(values.requisitionId);
                if (requisition) {
                    const allItemsFullyIssued = requisition.items.every(reqItem => {
                        const issued = values.items.find(issItem => issItem.itemId === reqItem.itemId);
                        return issued && issued.quantityIssued >= reqItem.quantityRequested;
                    });
                    const someItemsIssued = requisition.items.some(reqItem => {
                        const issued = values.items.find(issItem => issItem.itemId === reqItem.itemId);
                        return issued && issued.quantityIssued > 0;
                    });

                    if (allItemsFullyIssued) {
                        updateRequisitionStatus(values.requisitionId, 'Issued');
                    } else if (someItemsIssued) {
                        updateRequisitionStatus(values.requisitionId, 'Partially Issued');
                    }
                }
            }
            logAuditEvent(values.requisitionId ? 'FULFILL_REQUISITION' : 'CREATE_IMPROMPTU_ISSUANCE', `Items issued to ${issuedTo.name}. Items: ${JSON.stringify(issuedItemsDetails)}`, 'success', undefined, values.requisitionId, undefined, values);
            toast({
                title: "Items Issued",
                description: "The issuance has been recorded and stock updated.",
            });
            router.push('/issuance');
        } catch (error: any) {
            logAuditEvent(values.requisitionId ? 'FULFILL_REQUISITION_FAILURE' : 'CREATE_IMPROMPTU_ISSUANCE_FAILURE', `Failed to record issuance: ${error.message}`, 'failure', undefined, values.requisitionId, undefined, values);
            toast({
                title: "Error",
                description: "Failed to record issuance. Please try again.",
                variant: "destructive",
            });
            console.error("Failed to record issuance:", error);
        }
    }

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" className="h-7 w-7" asChild>
          <Link href="/issuance">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back to Issuance Log</span>
          </Link>
        </Button>
        <h1 className="text-2xl sm:text-3xl font-bold">New {form.getValues('requisitionId') ? "Requisition Fulfillment" : "Impromptu Issuance"}</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Issue Details</CardTitle>
          <CardDescription>
            {form.getValues('requisitionId')
                ? `Fulfill requisition ${getRequisitionById(form.getValues('requisitionId')!)?.requisitionNumber || form.getValues('requisitionId')}. Adjust quantities as needed.`
                : "Record items issued directly without a prior requisition."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <FormField
                    control={form.control}
                    name="recipientType"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Issued To (Type) *</FormLabel>
                        <Select onValueChange={(value) => {
                            field.onChange(value);
                            form.setValue('recipientId', ''); 
                        }} value={field.value ?? ''} disabled={!!form.getValues('requisitionId')}>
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
                            disabled={!selectedRecipientType || !!form.getValues('requisitionId')}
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
                                    <SelectItem value="NO_OPTIONS_PLACEHOLDER" disabled>No {selectedRecipientType?.toLowerCase() || 'recipient'}s available</SelectItem>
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
                          <Select onValueChange={itemField.onChange} value={itemField.value ?? ''} disabled={!!form.getValues('requisitionId') && !!itemField.value}>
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
                              )) : <SelectItem value="NO_ITEMS_PLACEHOLDER" disabled>No items in inventory</SelectItem>}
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
                      disabled={fields.length <= 1 || (!!form.getValues('requisitionId') && fields.length === 1)}
                      className="text-destructive hover:bg-destructive/10 mt-2 sm:mt-0 shrink-0"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                );
                })}
                {(!form.getValues('requisitionId') || fields.length === 0 ) && (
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

                <div className="flex justify-end space-x-2 pt-4">
                    <Button type="button" variant="outline" asChild>
                        <Link href="/issuance">Cancel</Link>
                    </Button>
                    <Button type="submit" disabled={form.formState.isSubmitting}>
                        {form.formState.isSubmitting ? "Issuing..." : "Record Issuance"}
                    </Button>
                </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}

