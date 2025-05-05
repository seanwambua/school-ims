
'use client';

import * as React from 'react';
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm } from "react-hook-form";
import { z } from "zod";
import Link from "next/link";
import { ArrowLeft, PlusCircle, Trash2 } from "lucide-react";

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
import type { Item, StaffMember, Grade } from '@/lib/types'; // Assuming these types exist

// Mock data (replace with actual data fetching)
const mockItems: Pick<Item, 'id' | 'name' | 'unit'>[] = Array.from({ length: 20 }, (_, i) => ({
  id: `item-${String(i + 1).padStart(3, '0')}`,
  name: `Inventory Item ${i + 1}`,
  unit: i % 2 === 0 ? 'pieces' : 'boxes',
}));

const mockStaff: Pick<StaffMember, 'id' | 'name'>[] = Array.from({ length: 5 }, (_, i) => ({
  id: `staff-${i+1}`,
  name: `Staff Member ${i + 1}`,
}));

const mockGrades: Pick<Grade, 'id' | 'name'>[] = Array.from({ length: 8 }, (_, i) => ({
    id: `grade-${i+1}`,
    name: `Grade ${i + 1}${i % 2 === 0 ? 'A' : 'B'}`,
}));

const requesterTypes = [
    { value: 'Staff', label: 'Staff Member' },
    { value: 'Grade', label: 'Grade/Class' },
    // Add other types if needed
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
    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
          requesterType: "",
          requesterId: "",
          reason: "",
          items: [{ itemId: "", quantityRequested: 1 }], // Start with one item row
        },
    });

    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: "items",
    });

    const selectedRequesterType = form.watch("requesterType");

    // TODO: Replace with actual submission logic (e.g., API call)
    function onSubmit(values: z.infer<typeof formSchema>) {
        console.log("Submitting new requisition:", values);
        // Simulate API call
        setTimeout(() => {
            toast({
                title: "Requisition Submitted",
                description: "Your request has been successfully submitted for approval.",
                variant: "default",
            });
            // Optionally redirect or reset form
            // form.reset();
            // router.push('/requisitions');
        }, 1000);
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
                 {/* Requester Type */}
                 <FormField
                    control={form.control}
                    name="requesterType"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Requesting For *</FormLabel>
                        <Select onValueChange={(value) => {
                            field.onChange(value);
                            form.setValue('requesterId', ''); // Reset specific requester when type changes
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

                 {/* Specific Requester */}
                 <FormField
                    control={form.control}
                    name="requesterId"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Specific {selectedRequesterType || 'Requester'} *</FormLabel>
                        <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            disabled={!selectedRequesterType} // Disable until type is selected
                            value={field.value} // Ensure value is controlled
                        >
                            <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder={`Select the ${selectedRequesterType?.toLowerCase() || 'requester'}`} />
                            </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                {!selectedRequesterType && <SelectItem value="" disabled>Select type first</SelectItem>}
                                {selectedRequesterType === 'Staff' && mockStaff.map((staff) => (
                                    <SelectItem key={staff.id} value={staff.id}>{staff.name}</SelectItem>
                                ))}
                                {selectedRequesterType === 'Grade' && mockGrades.map((grade) => (
                                    <SelectItem key={grade.id} value={grade.id}>{grade.name}</SelectItem>
                                ))}
                                {/* Add other types here */}
                            </SelectContent>
                        </Select>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                </div>

                 {/* Reason */}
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

              {/* Requested Items */}
              <div className="space-y-4">
                <FormLabel className="text-base font-semibold">Requested Items *</FormLabel>
                 {form.formState.errors.items?.root && (
                        <p className="text-sm font-medium text-destructive">
                            {form.formState.errors.items.root.message}
                        </p>
                 )}
                {fields.map((field, index) => (
                  <div key={field.id} className="flex flex-col sm:flex-row items-start sm:items-end gap-4 p-4 border rounded-md bg-muted/30">
                     {/* Item Selection */}
                    <FormField
                      control={form.control}
                      name={`items.${index}.itemId`}
                      render={({ field: itemField }) => (
                        <FormItem className="flex-grow w-full sm:w-auto">
                          {index === 0 && <FormLabel>Item</FormLabel>} {/* Show label only for first row */}
                          <Select onValueChange={itemField.onChange} defaultValue={itemField.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select an item" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {mockItems.map((item) => (
                                <SelectItem key={item.id} value={item.id}>
                                  {item.name} ({item.unit})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    {/* Quantity */}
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
                    {/* Remove Button */}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => remove(index)}
                      disabled={fields.length <= 1} // Disable removing if only one item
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


               {/* Submit Button */}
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
