
'use client';

import type * as React from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { z } from 'zod'; // Import z from zod

import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { StorageLocation } from '@/lib/types';

// Define the Zod schema for the item form.
// This can be imported if used in multiple places, but for now,
// it's assumed to be primarily used with this form component logic.
export const itemFormSchema = z.object({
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

export type ItemFormValues = z.infer<typeof itemFormSchema>;

interface ItemFormProps {
  form: UseFormReturn<ItemFormValues>;
  categories: string[];
  units: string[];
  locations: StorageLocation[];
  isEditing?: boolean; // To adjust labels like "Initial Quantity" vs "Current Quantity"
}

export function ItemForm({ form, categories, units, locations, isEditing = false }: ItemFormProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4">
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
            <Select onValueChange={field.onChange} value={field.value} defaultValue={field.value}>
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
            <FormLabel>{isEditing ? 'Current Quantity' : 'Initial Quantity'} *</FormLabel>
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
            <Select onValueChange={field.onChange} value={field.value} defaultValue={field.value}>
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
            <Select onValueChange={field.onChange} value={field.value ?? ''} defaultValue={field.value ?? ''}>
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Select a location (optional)" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="">None</SelectItem>
                {locations.map((loc) => (
                  <SelectItem key={loc.id} value={loc.name}>{loc.name}</SelectItem>
                ))}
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
              <Input placeholder="Supplier Name (optional)" {...field} value={field.value ?? ''} />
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
                value={field.value ?? ''}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}
