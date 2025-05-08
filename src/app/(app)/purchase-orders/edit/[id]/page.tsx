
'use client';

import * as React from 'react';
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm } from "react-hook-form";
import Link from "next/link";
import { ArrowLeft, PlusCircle, Trash2, DollarSign, Save } from "lucide-react";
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
import { useInventoryStore, useSettingsStore, usePurchaseOrderStore } from '@/lib/store';
import type { Item, PurchaseOrderItem, PurchaseOrder } from '@/lib/types';
import { purchaseOrderFormSchema, type PurchaseOrderFormValues } from '@/lib/schemas';
import { calculatePurchaseOrderTotal } from '@/lib/utils';
import { logAuditEvent } from '@/lib/audit-logger';


export default function EditPurchaseOrderPage() {
    const { toast } = useToast();
    const router = useRouter();
    const params = useParams();
    const poId = params.id as string;

    const { items: inventoryItems } = useInventoryStore();
    const { suppliers } = useSettingsStore();
    const { getPurchaseOrderById, updatePurchaseOrder } = usePurchaseOrderStore();

    const poToEdit = React.useMemo(() => getPurchaseOrderById(poId), [poId, getPurchaseOrderById]);

    const form = useForm<PurchaseOrderFormValues>({
        resolver: zodResolver(purchaseOrderFormSchema),
        defaultValues: {
          supplier: "",
          notes: "",
          items: [{ itemId: "", quantity: 1, unitPrice: 0 }], 
        },
    });

    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: "items",
    });
    
    React.useEffect(() => {
        if (poToEdit) {
             if (poToEdit.status !== 'Draft' && poToEdit.status !== 'Pending Approval') {
                 logAuditEvent('EDIT_PO_NOT_ALLOWED', `Attempted to edit PO ${poToEdit.poNumber} with status ${poToEdit.status}`, 'failure', undefined, poId);
                 toast({
                    title: "Cannot Edit",
                    description: `Purchase Order ${poToEdit.poNumber} is ${poToEdit.status} and cannot be edited.`,
                    variant: "destructive",
                });
                router.push('/purchase-orders');
                return;
            }
            form.reset({
                supplier: poToEdit.supplier || "",
                notes: poToEdit.notes || "",
                items: poToEdit.items.map(item => ({
                    itemId: item.itemId,
                    quantity: item.quantity,
                    unitPrice: item.unitPrice || 0, 
                })),
            });
             logAuditEvent('LOAD_EDIT_PO_FORM', `Loaded edit form for PO ${poToEdit.poNumber}`, 'info', undefined, poId);
        } else if (poId) {
             logAuditEvent('LOAD_EDIT_PO_FORM_FAILURE', `PO not found for ID: ${poId}`, 'failure', undefined, poId);
             toast({
                title: "Error",
                description: "Purchase Order not found.",
                variant: "destructive",
            });
            router.push('/purchase-orders');
        }
    }, [poToEdit, form, poId, router, toast]);


     const watchedItems = form.watch('items');
     const totalAmount = React.useMemo(() => {
         return calculatePurchaseOrderTotal(watchedItems);
     }, [watchedItems]);

    function onSubmit(values: PurchaseOrderFormValues) {
        if (!poToEdit) {
             toast({ title: "Error", description: "Cannot update PO, original not found.", variant: "destructive" });
            return;
        }
        const oldValues = { ...poToEdit };
        const orderItems: PurchaseOrderItem[] = values.items.map(item => {
            const invItem = inventoryItems.find(i => i.id === item.itemId);
            return {
                itemId: item.itemId,
                itemName: invItem?.name || "Unknown Item",
                quantity: item.quantity,
                unitPrice: item.unitPrice || 0, 
            };
        });
        
        try {
            updatePurchaseOrder({
                ...poToEdit,
                supplier: values.supplier,
                notes: values.notes,
                items: orderItems,
                status: poToEdit.status === 'Pending Approval' ? 'Pending Approval' : 'Draft', 
            });
            logAuditEvent('UPDATE_PO', `Updated PO ${poToEdit.poNumber}`, 'success', undefined, poId, oldValues, values);
            toast({
                title: "Purchase Order Updated",
                description: `Purchase Order ${poToEdit.poNumber} has been updated.`,
            });
            router.push('/purchase-orders');
        } catch (error: any) {
             logAuditEvent('UPDATE_PO_FAILURE', `Failed to update PO ${poToEdit.poNumber}: ${error.message}`, 'failure', undefined, poId, oldValues, values);
             toast({
                title: "Error",
                description: "Failed to update purchase order. Please try again.",
                variant: "destructive",
            });
            console.error("Failed to update PO:", error);
        }
    }

    if (!poToEdit && poId) {
        return <div className="flex justify-center items-center h-64"><p className="text-muted-foreground">Loading PO details...</p></div>;
    }

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" className="h-7 w-7" asChild>
          <Link href="/purchase-orders">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back to Purchase Orders</span>
          </Link>
        </Button>
        <h1 className="text-2xl sm:text-3xl font-bold">Edit Purchase Order {poToEdit?.poNumber}</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Order Details</CardTitle>
          <CardDescription>Modify the order details. Current status: {poToEdit?.status}</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                 <FormField
                    control={form.control}
                    name="supplier"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Supplier</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value ?? ''} >
                            <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder="Select a supplier (optional)" />
                            </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                            {suppliers.map((supplier) => (
                                <SelectItem key={supplier} value={supplier}>{supplier}</SelectItem>
                            ))}
                             {suppliers.length === 0 && (
                                <SelectItem value="NO_SUPPLIERS_PLACEHOLDER" disabled>No suppliers available</SelectItem>
                            )}
                            </SelectContent>
                        </Select>
                         <FormDescription>You can add supplier details later if needed.</FormDescription>
                        <FormMessage />
                        </FormItem>
                    )}
                    />

                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes / Instructions</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Add any specific instructions or notes for this order (optional)"
                          className="resize-y min-h-[80px]"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

              <div className="space-y-4">
                <FormLabel className="text-base font-semibold">Items to Order *</FormLabel>
                 {form.formState.errors.items?.root && (
                        <p className="text-sm font-medium text-destructive">
                            {form.formState.errors.items.root.message}
                        </p>
                 )}
                {fields.map((field, index) => (
                  <div key={field.id} className="grid grid-cols-1 sm:grid-cols-12 items-end gap-4 p-4 border rounded-md bg-muted/30">
                    <FormField
                      control={form.control}
                      name={`items.${index}.itemId`}
                      render={({ field: itemField }) => (
                        <FormItem className="sm:col-span-12 md:col-span-5">
                          {index === 0 && <FormLabel className="sm:hidden md:block">Item</FormLabel>}
                          <Select onValueChange={itemField.onChange} value={itemField.value ?? ''} >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select an item" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {inventoryItems.map((item) => (
                                <SelectItem key={item.id} value={item.id}>
                                  {item.name} ({item.unit})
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
                      name={`items.${index}.quantity`}
                      render={({ field: quantityField }) => (
                        <FormItem className="sm:col-span-6 md:col-span-2">
                         {index === 0 && <FormLabel className="sm:hidden md:block">Quantity</FormLabel>}
                          <FormControl>
                            <Input type="number" min="1" placeholder="Qty" {...quantityField} onChange={e => quantityField.onChange(parseInt(e.target.value, 10) || 0)} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`items.${index}.unitPrice`}
                      render={({ field: priceField }) => (
                        <FormItem className="sm:col-span-6 md:col-span-3">
                          {index === 0 && <FormLabel className="sm:hidden md:block">Unit Price</FormLabel>}
                           <div className="relative">
                             <DollarSign className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                             <FormControl>
                                <Input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  placeholder="0.00"
                                  className="pl-8"
                                  {...priceField}
                                  value={priceField.value ?? ''} 
                                  onChange={e => priceField.onChange(parseFloat(e.target.value) || 0)}
                                  />
                              </FormControl>
                           </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="sm:col-span-12 md:col-span-2 flex justify-end sm:justify-center md:justify-end">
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
                  onClick={() => append({ itemId: "", quantity: 1, unitPrice: 0 })}
                  className="mt-2"
                >
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Add Another Item
                </Button>
              </div>

              <div className="flex justify-end items-center pt-4 border-t">
                    <span className="text-sm text-muted-foreground mr-2">Estimated Total:</span>
                    <span className="text-lg font-semibold">
                        ${totalAmount.toFixed(2)}
                    </span>
              </div>

                <div className="flex justify-end space-x-2 pt-4">
                    <Button type="button" variant="outline" asChild>
                        <Link href="/purchase-orders">Cancel</Link>
                    </Button>
                    <Button type="submit" disabled={form.formState.isSubmitting}>
                        {form.formState.isSubmitting ? "Saving..." : <><Save className="mr-2 h-4 w-4" /> Save Changes</>}
                    </Button>
                </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
