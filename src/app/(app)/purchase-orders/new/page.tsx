
'use client';

import * as React from 'react';
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm } from "react-hook-form";
import { z } from "zod";
import Link from "next/link";
import { ArrowLeft, PlusCircle, Trash2, DollarSign } from "lucide-react"; // Added DollarSign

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
import type { Item } from '@/lib/types';

// Mock data (replace with actual data fetching)
const mockItems: Pick<Item, 'id' | 'name' | 'unit'>[] = Array.from({ length: 20 }, (_, i) => ({
  id: `item-${String(i + 1).padStart(3, '0')}`,
  name: `Inventory Item ${i + 1}`,
  unit: i % 2 === 0 ? 'pieces' : 'boxes',
}));

const mockSuppliers = ['Supplier A', 'Supplier B', 'Supplier C', 'Supplier D', 'New Supplier Inc.'];

// Schema for a single item in the PO
const purchaseOrderItemSchema = z.object({
  itemId: z.string().min(1, { message: "Please select an item." }),
  quantity: z.coerce.number().int().min(1, { message: "Quantity must be at least 1." }),
  unitPrice: z.coerce.number().min(0, { message: "Price cannot be negative." }).optional(),
});

// Schema for the main PO form
const formSchema = z.object({
  supplier: z.string().optional(), // Supplier can be optional initially
  notes: z.string().optional(),
  items: z.array(purchaseOrderItemSchema).min(1, { message: "Please add at least one item to the order." }),
});

export default function NewPurchaseOrderPage() {
    const { toast } = useToast();
    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
          supplier: "",
          notes: "",
          items: [{ itemId: "", quantity: 1, unitPrice: undefined }], // Start with one item row
        },
    });

    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: "items",
    });

     // Calculate total amount dynamically
     const watchedItems = form.watch('items');
     const totalAmount = React.useMemo(() => {
         return watchedItems.reduce((sum, item) => {
             const price = item.unitPrice ?? 0;
             const quantity = item.quantity ?? 0;
             return sum + (price * quantity);
         }, 0);
     }, [watchedItems]);

    // TODO: Replace with actual submission logic (e.g., API call to create PO draft)
    function onSubmit(values: z.infer<typeof formSchema>) {
        console.log("Submitting new purchase order:", values);
        // 1. Assign PO Number (server-side usually)
        // 2. Save PO as Draft or Pending Approval
        setTimeout(() => {
            toast({
                title: "Purchase Order Created",
                description: "The new purchase order has been saved as a draft.",
                variant: "default",
            });
            // Optionally redirect or reset form
            // form.reset();
            // router.push('/purchase-orders');
        }, 1000);
    }

  return (
    <>
      <div className="flex items-center gap-4 mb-6">
        <Button variant="outline" size="icon" className="h-7 w-7" asChild>
          <Link href="/purchase-orders">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back to Purchase Orders</span>
          </Link>
        </Button>
        <h1 className="text-3xl font-bold">New Purchase Order</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Order Details</CardTitle>
          <CardDescription>Create a new order to procure items from a supplier.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              {/* Supplier Selection */}
                 <FormField
                    control={form.control}
                    name="supplier"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Supplier</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder="Select a supplier (optional)" />
                            </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                            {mockSuppliers.map((supplier) => (
                                <SelectItem key={supplier} value={supplier}>{supplier}</SelectItem>
                            ))}
                             {/* Option to add a new supplier could be here */}
                            </SelectContent>
                        </Select>
                         <FormDescription>You can add supplier details later if needed.</FormDescription>
                        <FormMessage />
                        </FormItem>
                    )}
                    />

                 {/* Notes */}
                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes / Instructions</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Add any specific instructions or notes for this order (optional)"
                          className="resize-y"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

              {/* Ordered Items */}
              <div className="space-y-4">
                <FormLabel className="text-base font-semibold">Items to Order *</FormLabel>
                 {form.formState.errors.items?.root && (
                        <p className="text-sm font-medium text-destructive">
                            {form.formState.errors.items.root.message}
                        </p>
                 )}
                {fields.map((field, index) => (
                  <div key={field.id} className="grid grid-cols-1 sm:grid-cols-12 items-end gap-4 p-4 border rounded-md bg-muted/30">
                     {/* Item Selection */}
                    <FormField
                      control={form.control}
                      name={`items.${index}.itemId`}
                      render={({ field: itemField }) => (
                        <FormItem className="sm:col-span-5">
                          {index === 0 && <FormLabel>Item</FormLabel>}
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
                      name={`items.${index}.quantity`}
                      render={({ field: quantityField }) => (
                        <FormItem className="sm:col-span-2">
                         {index === 0 && <FormLabel>Quantity</FormLabel>}
                          <FormControl>
                            <Input type="number" min="1" placeholder="Qty" {...quantityField} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                     {/* Unit Price */}
                    <FormField
                      control={form.control}
                      name={`items.${index}.unitPrice`}
                      render={({ field: priceField }) => (
                        <FormItem className="sm:col-span-3">
                          {index === 0 && <FormLabel>Unit Price</FormLabel>}
                           <div className="relative">
                             <DollarSign className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                             <FormControl>
                                <Input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  placeholder="0.00"
                                  className="pl-8" // Add padding for the icon
                                  {...priceField}
                                  value={priceField.value ?? ''} // Handle undefined initial value
                                  />
                              </FormControl>
                           </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    {/* Remove Button */}
                    <div className="sm:col-span-2 flex justify-end sm:justify-center">
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => remove(index)}
                            disabled={fields.length <= 1}
                            className="text-destructive hover:bg-destructive/10"
                            aria-label="Remove item"
                            >
                            <Trash2 className="h-4 w-4" />
                        </Button>
                     </div>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => append({ itemId: "", quantity: 1, unitPrice: undefined })}
                  className="mt-2"
                >
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Add Another Item
                </Button>
              </div>

              {/* Total Amount Display */}
              <div className="flex justify-end items-center pt-4 border-t">
                    <span className="text-sm text-muted-foreground mr-2">Estimated Total:</span>
                    <span className="text-lg font-semibold">
                        ${totalAmount.toFixed(2)}
                    </span>
              </div>


               {/* Submit Button */}
                <div className="flex justify-end space-x-2 pt-4">
                    <Button type="button" variant="outline" asChild>
                        <Link href="/purchase-orders">Cancel</Link>
                    </Button>
                    <Button type="submit" disabled={form.formState.isSubmitting}>
                        {form.formState.isSubmitting ? "Saving..." : "Save as Draft"}
                    </Button>
                    {/* TODO: Add a "Submit for Approval" button */}
                     {/* <Button type="submit" disabled={form.formState.isSubmitting} onClick={() => console.log("Submit for Approval")}>
                        {form.formState.isSubmitting ? "Submitting..." : "Submit for Approval"}
                    </Button> */}
                </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </>
  );
}
