
'use client';

import * as React from 'react';
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import Link from "next/link";
import { ArrowLeft, Save } from "lucide-react";
import { useRouter, useParams } from 'next/navigation';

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
import { useInventoryStore, useSettingsStore } from "@/lib/store";
import type { Item } from '@/lib/types';

const formSchema = z.object({
  name: z.string().min(2, {
    message: "Item name must be at least 2 characters.",
  }),
  description: z.string().optional(),
  category: z.string().min(1, { message: "Please select a category." }),
  quantity: z.coerce.number().int().min(0, { message: "Quantity cannot be negative." }),
  unit: z.string().min(1, { message: "Please select a unit." }),
  reorderPoint: z.coerce.number().int().min(0, { message: "Reorder point cannot be negative." }),
  location: z.string().optional(),
  supplier: z.string().optional(),
});

export default function EditInventoryItemPage() {
    const { toast } = useToast();
    const router = useRouter();
    const params = useParams();
    const itemId = params.id as string;

    const { getItemById, updateItem } = useInventoryStore();
    const { categories, units } = useSettingsStore();
    const { locations } = useInventoryStore();

    const itemToEdit = React.useMemo(() => getItemById(itemId), [itemId, getItemById]);

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            name: "",
            description: "",
            category: "",
            quantity: 0,
            unit: "",
            reorderPoint: 10,
            location: "",
            supplier: "",
        },
    });

    React.useEffect(() => {
        if (itemToEdit) {
            form.reset({
                name: itemToEdit.name,
                description: itemToEdit.description || "",
                category: itemToEdit.category,
                quantity: itemToEdit.quantity,
                unit: itemToEdit.unit,
                reorderPoint: itemToEdit.reorderPoint,
                location: itemToEdit.location || "",
                supplier: itemToEdit.supplier || "",
            });
        } else if (itemId) {
            // Item not found, maybe redirect or show error
             toast({
                title: "Error",
                description: "Item not found. It might have been deleted.",
                variant: "destructive",
            });
            router.push('/inventory');
        }
    }, [itemToEdit, form, itemId, router, toast]);


    function onSubmit(values: z.infer<typeof formSchema>) {
        if (!itemToEdit) {
            toast({ title: "Error", description: "Cannot update item, original not found.", variant: "destructive" });
            return;
        }
        try {
            updateItem({
                ...itemToEdit, // Spread existing item to keep ID and lastUpdated (which updateItem will refresh)
                ...values, // Spread new form values
            });
            toast({
                title: "Item Updated",
                description: `Successfully updated "${values.name}".`,
            });
            router.push('/inventory');
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to update item. Please try again.",
                variant: "destructive",
            });
            console.error("Failed to update item:", error);
        }
    }

    if (!itemToEdit && itemId) { // Still loading or item genuinely not found
        return (
            <div className="flex justify-center items-center h-64">
                <p className="text-muted-foreground">Loading item details or item not found...</p>
            </div>
        );
    }
    if (!itemToEdit && !itemId) { // Should not happen if routing is correct
        router.push('/inventory');
        return null;
    }


  return (
    <>
      <div className="flex items-center gap-4 mb-6">
        <Button variant="outline" size="icon" className="h-7 w-7" asChild>
          <Link href="/inventory">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back to Inventory</span>
          </Link>
        </Button>
        <h1 className="text-3xl font-bold">Edit Inventory Item</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Update "{itemToEdit?.name}"</CardTitle>
          <CardDescription>Modify the details for this inventory item.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Item Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Blue Ballpoint Pens" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                 <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Category *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder="Select a category" />
                            </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                            {categories.map((cat) => (
                                <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                            ))}
                            </SelectContent>
                        </Select>
                        <FormMessage />
                        </FormItem>
                    )}
                    />

                <FormField
                  control={form.control}
                  name="quantity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Current Quantity *</FormLabel>
                      <FormControl>
                        <Input type="number" min="0" placeholder="0" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                 <FormField
                    control={form.control}
                    name="unit"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Unit *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder="Select unit of measurement" />
                            </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                            {units.map((unit) => (
                                <SelectItem key={unit} value={unit}>{unit}</SelectItem>
                            ))}
                            </SelectContent>
                        </Select>
                        <FormMessage />
                        </FormItem>
                    )}
                    />

                <FormField
                  control={form.control}
                  name="reorderPoint"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Reorder Point *</FormLabel>
                      <FormControl>
                        <Input type="number" min="0" placeholder="10" {...field} />
                      </FormControl>
                      <FormDescription>
                        Minimum quantity before needing to reorder.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                 <FormField
                    control={form.control}
                    name="location"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Storage Location</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder="Select a location (optional)" />
                            </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                            {locations.map((loc) => (
                                <SelectItem key={loc.id} value={loc.name}>{loc.name}</SelectItem>
                            ))}
                             <SelectItem value="N/A">Not Assigned</SelectItem>
                            </SelectContent>
                        </Select>
                        <FormMessage />
                        </FormItem>
                    )}
                    />

                <FormField
                  control={form.control}
                  name="supplier"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Supplier</FormLabel>
                      <FormControl>
                        <Input placeholder="Supplier Name (optional)" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem className="md:col-span-2">
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Add any relevant details (optional)"
                          className="resize-y"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

                <div className="flex justify-end space-x-2 pt-4">
                    <Button type="button" variant="outline" asChild>
                        <Link href="/inventory">Cancel</Link>
                    </Button>
                    <Button type="submit" disabled={form.formState.isSubmitting}>
                        {form.formState.isSubmitting ? "Saving..." : <><Save className="mr-2 h-4 w-4" /> Save Changes</>}
                    </Button>
                </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </>
  );
}
