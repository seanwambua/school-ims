// src/components/sync-confirmation-dialog.tsx
'use client';

import * as React from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { LocalChange, CloudChange } from '@/lib/types';
import { Badge } from './ui/badge';

interface SyncConfirmationDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  localChangesCount: number;
  cloudChangesCount: number;
  // Potentially pass more detailed changes for display if needed
}

export function SyncConfirmationDialog({
  isOpen,
  onOpenChange,
  onConfirm,
  localChangesCount,
  cloudChangesCount,
}: SyncConfirmationDialogProps) {
  if (!isOpen) return null;

  return (
    <AlertDialog open={isOpen} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Confirm Data Synchronization</AlertDialogTitle>
          <AlertDialogDescription>
            The following changes will be made:
          </AlertDialogDescription>
        </AlertDialogHeader>
        <ScrollArea className="max-h-[60vh] p-1 my-4">
          <div className="space-y-3 text-sm">
            {localChangesCount > 0 && (
              <p>
                <Badge variant="secondary" className="mr-2">{localChangesCount}</Badge>
                local change(s) will be pushed to the cloud.
              </p>
            )}
            {cloudChangesCount > 0 && (
              <p>
                <Badge variant="outline" className="mr-2">{cloudChangesCount}</Badge>
                change(s) from the cloud will be applied locally.
              </p>
            )}
            {(localChangesCount === 0 && cloudChangesCount === 0) && (
                <p>No significant changes detected for synchronization.</p>
            )}
            <p className="text-xs text-muted-foreground pt-2">
                It's recommended to ensure your internet connection is stable.
                Complex conflicts (e.g., an item deleted locally but updated in the cloud)
                might require manual review later if not automatically resolved.
            </p>
          </div>
        </ScrollArea>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} disabled={localChangesCount === 0 && cloudChangesCount === 0}>
            Proceed with Sync
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
