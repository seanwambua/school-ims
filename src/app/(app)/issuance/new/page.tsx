
'use client';

import * as React from 'react';
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm } from "react-hook-form";
import { z } from "zod";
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

const recipientTypes = [
    { value: 'Staff', label: 'Staff Member' },
    { value: 'Grade', label: 'Grade/Class' },
];

const issuedItemSchema = z.object({
  itemId: z.string().min(1, { message: "Please select an item." }),
  quantityIssued: z.coerce.number().int().min(1, { message: "Quantity must be at least 1." }),
});

const formSchema = z.object({
  recipientType: z.string().min(1, { message: "Please select recipient type." }),
  recipientId: z.string().min(1, { message: "Please select the specific recipient." }),
  notes: z.string().optional(),
  items: z.array(issuedItemSchema).min(1, { message: "Please add at least one item to issue." }),
  requisitionId: z.string().optional(), // For linking if this issuance fulfills a requisition
});

export default function NewImpromptuIssuancePage() {
    const { toast } = useToast();
    const router = useRouter();
    const searchParams = useSearchParams();
    const requisitionIdFromQuery = searchParams.get('requisitionId');

    const { items: inventoryItems, updateItem: updateInventoryItem, getItemById } = useInventoryStore();
    const { staffMembers, grades } = useSettingsStore();
    const { addIssue } = useIssuanceStore();
    const { getRequisitionById, updateRequisitionStatus } = useRequisitionStore();

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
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
                form.setValue('recipientType', requisition.requestedBy.type);
                form.setValue('recipientId', requisition.requestedBy.id);
                form.setValue('notes', requisition.reason || '');
                form.setValue('items', requisition.items.map(item => ({
                    itemId: item.itemId,
                    // Check available stock for requested quantity, default to min(requested, available) or 1
                    quantityIssued: Math.min(
                        item.quantityRequested,
                        inventoryItems.find(invItem => invItem.id === item.itemId)?.quantity || item.quantityRequested
                    ) || 1,
                })));
            }
        }
    }, [requisitionIdFromQuery, getRequisitionById, form, inventoryItems]);


    const selectedRecipientType = form.watch("recipientType");

    function onSubmit(values: z.infer<typeof formSchema>) {
        const issuedTo = selectedRecipientType === 'Staff'
            ? staffMembers.find(s => s.id === values.recipientId)
            : grades.find(g => g.id === values.recipientId);

        if (!issuedTo) {
            toast({ title: "Error", description: "Invalid recipient selected.", variant: "destructive" });
            return;
        }

        // Stock availability check and update
        for (const issuedItem of values.items) {
            const stockItem = getItemById(issuedItem.itemId);
            if (!stockItem || stockItem.quantity < issuedItem.quantityIssued) {
                toast({
                    title: "Insufficient Stock",
                    description: `Not enough stock for "${stockItem?.name || issuedItem.itemId}". Available: ${stockItem?.quantity || 0}.`,
                    variant: "destructive",
                });
                return;
            }
        }

        try {
            // Record each issued item
            values.items.forEach(issuedItem => {
                 const stockItem = getItemById(issuedItem.itemId); // Fetch fresh item data
                 if (stockItem) {
                    addIssue({
                        itemId: issuedItem.itemId,
                        itemName: stockItem.name,
                        quantityIssued: issuedItem.quantityIssued,
                        issuedTo: {
                            id: issuedTo.id,
                            name: issuedTo.name,
                            type: selectedRecipientType as 'Staff' | 'Grade',
                        },
                        issuedBy: "staff-current-user-mock", // Replace with actual logged-in user ID
                        type: values.requisitionId ? 'Requisition' : 'Impromptu',
                        requisitionId: values.requisitionId,
                        notes: values.notes,
                    });

                    // Update inventory quantity
                    updateInventoryItem({
                        ...stockItem,
                        quantity: stockItem.quantity - issuedItem.quantityIssued,
                    });
                 }
            });

            // If this issuance is tied to a requisition, update its status
            if (values.requisitionId) {
                // Basic logic: if all items are issued (or more), mark as 'Issued'.
                // More complex logic for 'Partially Issued' could be added.
                const requisition = getRequisitionById(values.requisitionId);
                if (requisition) {
                    const allItemsIssued = requisition.items.every(reqItem => {
                        const issued = values.items.find(issItem => issItem.itemId === reqItem.itemId);
                        return issued && issued.quantityIssued >= reqItem.quantityRequested;
                    });
                    if (allItemsIssued) {
                        updateRequisitionStatus(values.requisitionId, 'Issued');
                    } else {
                         // Basic partial issue check, could be more robust
                        const someItemsIssued = requisition.items.some(reqItem => {
                             const issued = values.items.find(issItem => issItem.itemId === reqItem.itemId);
                             return issued && issued.quantityIssued > 0;
                        });
                        if (someItemsIssued) {
                             updateRequisitionStatus(values.requisitionId, 'Partially Issued');
                        }
                    }
                }
            }

            toast({
                title: "Items Issued",
                description: "The issuance has been recorded and stock updated.",
            });
            router.push('/issuance');
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to record issuance. Please try again.",
                variant: "destructive",
            });
            console.error("Failed to record issuance:", error);
        }
    }

  return (
    <>
      <div className="flex items-center gap-4 mb-6">
        <Button variant="outline" size="icon" className="h-7 w-7" asChild>
          <Link href="/issuance">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back to Issuance Log</span>
          </Link>
        </Button>
        <h1 className="text-3xl font-bold">New {requisitionIdFromQuery ? "Requisition Fulfillment" : "Impromptu Issuance"}</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Issue Details</CardTitle>
          <CardDescription>
            {requisitionIdFromQuery
                ? `Fulfill requisition ${requisitionIdFromQuery}. Adjust quantities as needed.`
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
                        }} value={field.value} disabled={!!requisitionIdFromQuery}>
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
                            value={field.value}
                            disabled={!selectedRecipientType || !!requisitionIdFromQuery}
                        >
                            <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder={`Select the ${selectedRecipientType?.toLowerCase() || 'recipient'}`} />
                            </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                {!selectedRecipientType && <SelectItem value="" disabled>Select type first</SelectItem>}
                                {selectedRecipientType === 'Staff' && staffMembers.map((staff) => (
                                    <SelectItem key={staff.id} value={staff.id}>{staff.name} ({staff.role})</SelectItem>
                                ))}
                                {selectedRecipientType === 'Grade' && grades.map((grade) => (
                                    <SelectItem key={grade.id} value={grade.id}>{grade.name}</SelectItem>
                                ))}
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
                          className="resize-y"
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
                          {index === 0 && <FormLabel>Item</FormLabel>}
                          <Select onValueChange={itemField.onChange} value={itemField.value} disabled={!!requisitionIdFromQuery && !!field.itemId}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select an item" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {inventoryItems.map((item) => (
                                <SelectItem key={item.id} value={item.id}>
                                  {item.name} ({item.unit}) - Stock: {item.quantity}
                                </SelectItem>
                              ))}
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
                        <FormItem className="w-full sm:w-24">
                         {index === 0 && <FormLabel>Quantity</FormLabel>}
                          <FormControl>
                            <Input type="number" min="1" max={selectedItemInfo?.quantity} placeholder="Qty" {...quantityField} />
                          </FormControl>
                          {selectedItemInfo && quantityField.value > selectedItemInfo.quantity && (
                            <FormDescription className="text-destructive">Max: {selectedItemInfo.quantity}</FormDescription>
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
                      disabled={fields.length <= 1 || (!!requisitionIdFromQuery && fields.length === 1)}
                      className="text-destructive hover:bg-destructive/10 mt-2 sm:mt-0"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                );
                })}
                {(!requisitionIdFromQuery || fields.length === 0 ) && (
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
    </>
  );
}
