
'use client';

import * as React from 'react';
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm } from "react-hook-form";
import { z } from "zod";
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
import { useInventoryStore, useSettingsStore, useRequisitionStore } from '@/lib/store';
import type { Item, StaffMember, Grade, RequisitionItem } from '@/lib/types';

const requesterTypes = [
    { value: 'Staff', label: 'Staff Member' },
    { value: 'Grade', label: 'Grade/Class' },
];

const requisitionItemSchema = z.object({
  itemId: z.string().min(1, { message: "Please select an item." }),
  quantityRequested: z.coerce.number().int().min(1, { message: "Quantity must be at least 1." }),
});

const formSchema = z.object({
  requesterType: z.string().min(1, { message: "Please select requester type." }),
  requesterId: z.string().min(1, { message: "Please select the specific requester." }),
  reason: z.string().optional(),
  items: z.array(requisitionItemSchema).min(1, { message: "Please add at least one item." }),
});

export default function NewRequisitionPage() {
    const { toast } = useToast();
    const router = useRouter();
    const { items: inventoryItems } = useInventoryStore();
    const { staffMembers, grades } = useSettingsStore();
    const { addRequisition } = useRequisitionStore();

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
          requesterType: "",
          requesterId: "",
          reason: "",
          items: [{ itemId: "", quantityRequested: 1 }],
        },
    });

    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: "items",
    });

    const selectedRequesterType = form.watch("requesterType");

    function onSubmit(values: z.infer<typeof formSchema>) {
        const requestedBy = selectedRequesterType === 'Staff'
            ? staffMembers.find(s => s.id === values.requesterId)
            : grades.find(g => g.id === values.requesterId);

        if (!requestedBy) {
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
            addRequisition({
                requestedBy: {
                    id: requestedBy.id,
                    name: requestedBy.name,
                    type: selectedRequesterType as 'Staff' | 'Grade',
                },
                items: requisitionItems,
                reason: values.reason,
            });
            toast({
                title: "Requisition Submitted",
                description: "Your request has been successfully submitted for approval.",
            });
            router.push('/requisitions');
        } catch (error) {
             toast({
                title: "Error",
                description: "Failed to submit requisition. Please try again.",
                variant: "destructive",
            });
            console.error("Failed to submit requisition:", error);
        }
    }

  return (
    <>
      <div className="flex items-center gap-4 mb-6">
        <Button variant="outline" size="icon" className="h-7 w-7" asChild>
          <Link href="/requisitions">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back to Requisitions</span>
          </Link>
        </Button>
        <h1 className="text-3xl font-bold">New Item Requisition</h1>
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
                        }} defaultValue={field.value}>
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
                            value={field.value}
                            disabled={!selectedRequesterType}
                        >
                            <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder={`Select the ${selectedRequesterType?.toLowerCase() || 'requester'}`} />
                            </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                {!selectedRequesterType && <SelectItem value="" disabled>Select type first</SelectItem>}
                                {selectedRequesterType === 'Staff' && staffMembers.map((staff) => (
                                    <SelectItem key={staff.id} value={staff.id}>{staff.name} ({staff.role})</SelectItem>
                                ))}
                                {selectedRequesterType === 'Grade' && grades.map((grade) => (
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
                  name="reason"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Reason for Request</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Briefly explain why the items are needed (optional)"
                          className="resize-y"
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
                          {index === 0 && <FormLabel>Item</FormLabel>}
                          <Select onValueChange={itemField.onChange} defaultValue={itemField.value}>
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
                      name={`items.${index}.quantityRequested`}
                      render={({ field: quantityField }) => (
                        <FormItem className="w-full sm:w-24">
                         {index === 0 && <FormLabel>Quantity</FormLabel>}
                          <FormControl>
                            <Input type="number" min="1" placeholder="Qty" {...quantityField} />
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
                      className="text-destructive hover:bg-destructive/10 mt-2 sm:mt-0"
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
    </>
  );
}
