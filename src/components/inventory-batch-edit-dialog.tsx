
'use client';

import * as React from 'react';
import type { UseFormReturn } from 'react-hook-form';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { InventoryBatchEditForm } from './inventory-batch-edit-form';
import type { ItemBatchEditFormValues } from '@/lib/schemas';
import type { StorageLocation } from '@/lib/types';
import { useSettingsStore } from '@/lib/store';

interface InventoryBatchEditDialogProps {
  isOpen: boolean;
  onClose: () => void;
  form: UseFormReturn<ItemBatchEditFormValues>;
  onSubmit: (values: ItemBatchEditFormValues) => void;
  selectedItemCount: number;
  inventoryLocations: StorageLocation[]; // Passed down from page
}

export function InventoryBatchEditDialog({
  isOpen,
  onClose,
  form,
  onSubmit,
  selectedItemCount,
  inventoryLocations,
}: InventoryBatchEditDialogProps) {
  const { categories, units, suppliers } = useSettingsStore();

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-lg md:max-w-xl">
        <DialogHeader>
          <DialogTitle>Batch Edit Items ({selectedItemCount})</DialogTitle>
          <DialogDescription>
            Apply changes to all selected inventory items. Only checked fields will be updated.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <InventoryBatchEditForm
              form={form}
              categories={categories}
              units={units}
              locations={inventoryLocations}
              suppliers={suppliers}
            />
            <DialogFooter className="pt-6">
              <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? 'Applying...' : `Apply Changes to ${selectedItemCount} Item(s)`}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
