
'use client';

import * as React from 'react';
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm } from "react-hook-form";
import Link from "next/link";
import { ArrowLeft, PlusCircle, Trash2 } from "lucide-react";
import { useRouter } from 'next/navigation';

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
import { useInventoryStore, useSettingsStore, useRequisitionStore } from '@/lib/store';
import type { Item, StaffMember, Grade, RequisitionItem } from '@/lib/types';
import { requisitionFormSchema, type RequisitionFormValues } from '@/lib/schemas';
import { logAuditEvent } from '@/lib/audit-logger';

const requesterTypes = [
    { value: 'Staff', label: 'Staff Member' },
    { value: 'Grade', label: 'Grade/Class' },
];


export default function NewRequisitionPage() {
    const { toast } = useToast();
    const router = useRouter();
    const { items: inventoryItems } = useInventoryStore();
    const { staffMembers, grades } = useSettingsStore();
    const { addRequisition } = useRequisitionStore();

    const form = useForm<RequisitionFormValues>({
        resolver: zodResolver(requisitionFormSchema),
        defaultValues: {
          requesterType: "",
          requesterId: "",
          reason: "",
          items: [{ itemId: "", quantityRequested: 1 }],
        },
    });

    React.useEffect(() => {
      logAuditEvent('LOAD_NEW_REQUISITION_FORM', 'User loaded new requisition form.');
    }, []);

    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: "items",
    });

    const selectedRequesterType = form.watch("requesterType");

    function onSubmit(values: RequisitionFormValues) {
        const requestedBy = selectedRequesterType === 'Staff'
            ? staffMembers.find(s => s.id === values.requesterId)
            : grades.find(g => g.id === values.requesterId);

        if (!requestedBy) {
             logAuditEvent('CREATE_REQUISITION_FAILURE', `Invalid requester: Type - ${values.requesterType}, ID - ${values.requesterId}`, 'failure', undefined, undefined, undefined, values);
            toast({ title: "Error", description: "Invalid requester selected.", variant: "destructive" });
            return;
        }
        
        const requisitionItems: RequisitionItem[] = values.items.map(item => {
            const invItem = inventoryItems.find(i => i.id === item.itemId);
            return {
                itemId: item.itemId,
                itemName: invItem?.name || "Unknown Item",
                quantityRequested: item.quantityRequested,
            };
        });

        try {
            const newReq = addRequisition({
                requestedBy: {
                    id: requestedBy.id,
                    name: requestedBy.name,
                    type: selectedRequesterType as 'Staff' | 'Grade',
                },
                items: requisitionItems,
                reason: values.reason,
            });
            logAuditEvent('CREATE_REQUISITION', `Created requisition ${newReq.requisitionNumber}`, 'success', undefined, newReq.id, undefined, values);
            toast({
                title: "Requisition Submitted",
                description: "Your request has been successfully submitted for approval.",
            });
            router.push('/requisitions');
        } catch (error: any) {
            logAuditEvent('CREATE_REQUISITION_FAILURE', `Failed to submit requisition: ${error.message}`, 'failure', undefined, undefined, undefined, values);
             toast({
                title: "Error",
                description: "Failed to submit requisition. Please try again.",
                variant: "destructive",
            });
            console.error("Failed to submit requisition:", error);
        }
    }

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" className="h-7 w-7" asChild>
          <Link href="/requisitions">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back to Requisitions</span>
          </Link>
        </Button>
        <h1 className="text-2xl sm:text-3xl font-bold">New Item Requisition</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Requisition Details</CardTitle>
          <CardDescription>Request items from the school inventory.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <FormField
                    control={form.control}
                    name="requesterType"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Requesting For *</FormLabel>
                        <Select onValueChange={(value) => {
                            field.onChange(value);
                            form.setValue('requesterId', ''); 
                        }} value={field.value ?? ''} >
                            <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder="Select who needs the items" />
                            </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                            {requesterTypes.map((type) => (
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
                    name="requesterId"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Specific {selectedRequesterType || 'Requester'} *</FormLabel>
                        <Select
                            onValueChange={field.onChange}
                            value={field.value ?? ''}
                            disabled={!selectedRequesterType}
                        >
                            <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder={`Select the ${selectedRequesterType?.toLowerCase() || 'requester'}`} />
                            </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                {selectedRequesterType === 'Staff' && staffMembers.map((staff) => (
                                    <SelectItem key={staff.id} value={staff.id}>{staff.name} ({staff.role})</SelectItem>
                                ))}
                                {selectedRequesterType === 'Grade' && grades.map((grade) => (
                                    <SelectItem key={grade.id} value={grade.id}>{grade.name}</SelectItem>
                                ))}
                                {(!selectedRequesterType || (selectedRequesterType === 'Staff' && staffMembers.length === 0) || (selectedRequesterType === 'Grade' && grades.length === 0)) && (
                                    <SelectItem value="NO_OPTIONS_PLACEHOLDER" disabled>No {selectedRequesterType?.toLowerCase() || 'requester'}s available</SelectItem>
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
                  <div key={field.id} className="flex flex-col sm:flex-row items-start sm:items-end gap-4 p-4 border rounded-md bg-muted/30">
                    <FormField
                      control={form.control}
                      name={`items.${index}.itemId`}
                      render={({ field: itemField }) => (
                        <FormItem className="flex-grow w-full sm:w-auto">
                          {index === 0 && <FormLabel className="sm:hidden">Item</FormLabel>}
                          <Select onValueChange={itemField.onChange} value={itemField.value ?? ''}>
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
                               {inventoryItems.length === 0 && (
                                <SelectItem value="NO_ITEMS_PLACEHOLDER" disabled>No items in inventory</SelectItem>
                              )}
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
                        <FormItem className="w-full sm:w-24 shrink-0">
                         {index === 0 && <FormLabel className="sm:hidden">Quantity</FormLabel>}
                          <FormControl>
                            <Input type="number" min="1" placeholder="Qty" {...quantityField} onChange={e => quantityField.onChange(parseInt(e.target.value, 10) || 0)} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => remove(index)}
                      disabled={fields.length <= 1}
                      className="text-destructive hover:bg-destructive/10 mt-2 sm:mt-0 shrink-0"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => append({ itemId: "", quantityRequested: 1 })}
                  className="mt-2"
                >
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Add Another Item
                </Button>
              </div>

                <div className="flex justify-end space-x-2 pt-4">
                    <Button type="button" variant="outline" asChild>
                        <Link href="/requisitions">Cancel</Link>
                    </Button>
                    <Button type="submit" disabled={form.formState.isSubmitting}>
                        {form.formState.isSubmitting ? "Submitting..." : "Submit Requisition"}
                    </Button>
                </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
