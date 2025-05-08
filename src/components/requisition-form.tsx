
'use client';

import * as React from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { useFieldArray } from "react-hook-form";
import { PlusCircle, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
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
import type { Item, StaffMember, Grade } from '@/lib/types';
import type { RequisitionFormValues } from '@/lib/schemas';

const requesterTypes = [
    { value: 'Staff', label: 'Staff Member' },
    { value: 'Grade', label: 'Grade/Class' },
];

interface RequisitionFormProps {
  form: UseFormReturn<RequisitionFormValues>;
  inventoryItems: Item[];
  staffMembers: StaffMember[];
  grades: Grade[];
  // onSubmit: (values: RequisitionFormValues) => void; // onSubmit will be handled by the dialog's form tag
  isEditing?: boolean;
}

export function RequisitionForm({
  form,
  inventoryItems,
  staffMembers,
  grades,
  isEditing = false,
}: RequisitionFormProps) {
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  const selectedRequesterType = form.watch("requesterType");

  return (
    <div className="space-y-6 py-4 max-h-[70vh] overflow-y-auto pr-2">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField
          control={form.control}
          name="requesterType"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Requesting For *</FormLabel>
              <Select 
                onValueChange={(value) => {
                    field.onChange(value);
                    form.setValue('requesterId', ''); 
                }} 
                value={field.value ?? ''} 
                // disabled={isEditing} // Could make this non-editable for edits
              >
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
                // disabled={!selectedRequesterType || isEditing} // Could make this non-editable for edits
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
                    <SelectItem value="NO_OPTIONS_PLACEHOLDER_REQ_FORM" disabled>No {selectedRequesterType?.toLowerCase() || 'requester'}s available</SelectItem>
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
                value={field.value ?? ''}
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
                      {inventoryItems.length > 0 ? inventoryItems.map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.name} ({item.unit}) - Stock: {item.quantity}
                        </SelectItem>
                      )) : <SelectItem value="NO_ITEMS_PLACEHOLDER_REQ_FORM" disabled>No items in inventory</SelectItem>}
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
    </div>
  );
}
