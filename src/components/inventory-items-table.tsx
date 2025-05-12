
'use client';

import * as React from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, FileEdit, Trash2 } from "lucide-react";
import type { Item } from "@/lib/types";
import { useInventoryStore, useUIDialogStore } from '@/lib/store';
import { useToast } from '@/hooks/use-toast';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ClientOnlyDate } from '@/components/client-only-date';
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { logAuditEvent } from '@/lib/audit-logger';


interface InventoryItemsTableProps {
  items: Item[];
  selectedItems: string[];
  onSelectedItemsChange: (selectedIds: string[]) => void;
  onEditItem: (itemId: string) => void;
  startIndex?: number; // For auto-numbering
}

export default function InventoryItemsTable({ items, selectedItems, onSelectedItemsChange, onEditItem, startIndex = 0 }: InventoryItemsTableProps) {
  const { deleteItem, getItemById } = useInventoryStore();
  const { openEditItemDialog } = useUIDialogStore();
  const { toast } = useToast();
  const [isClient, setIsClient] = React.useState(false);

  const [isDeleteItemAlertDialogOpen, setIsDeleteItemAlertDialogOpen] = React.useState(false);
  const [itemToDeleteId, setItemToDeleteId] = React.useState<string | null>(null);

  React.useEffect(() => {
    setIsClient(true);
  }, []);

  const itemAboutToBeDeleted = itemToDeleteId ? getItemById(itemToDeleteId) : null;

  const handleDeleteConfirmation = (itemId: string) => {
    const item = getItemById(itemId);
    if (item) {
        logAuditEvent('DELETE_ITEM_INITIATED', `User initiated delete for item "${item.name}" (ID: ${itemId})`, 'pending');
        setItemToDeleteId(itemId);
        setIsDeleteItemAlertDialogOpen(true);
    }
  };

  const executeDeleteItem = () => {
    if (itemAboutToBeDeleted) {
      const oldItemValue = { ...itemAboutToBeDeleted };
      deleteItem(itemAboutToBeDeleted.id);
      logAuditEvent('DELETE_ITEM', `Deleted item "${oldItemValue.name}" (ID: ${oldItemValue.id})`, 'success', undefined, oldItemValue.id, oldItemValue);
      toast({
        title: "Item Deleted",
        description: `"${oldItemValue.name}" has been removed from inventory.`,
      });
      setIsDeleteItemAlertDialogOpen(false);
      setItemToDeleteId(null);
      // If the deleted item was selected, remove it from selection
      if (selectedItems.includes(oldItemValue.id)) {
        onSelectedItemsChange(selectedItems.filter(id => id !== oldItemValue.id));
      }
    }
  };


  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      onSelectedItemsChange(items.map(item => item.id));
    } else {
      onSelectedItemsChange([]);
    }
  };

  const handleSelectSingle = (itemId: string, checked: boolean) => {
    if (checked) {
      onSelectedItemsChange([...selectedItems, itemId]);
    } else {
      onSelectedItemsChange(selectedItems.filter(id => id !== itemId));
    }
  };

  const isSelectAllIndeterminate = selectedItems.length > 0 && selectedItems.length < items.length;
  const isSelectAllChecked = selectedItems.length === items.length && items.length > 0;

  let selectAllCheckedState: boolean | 'indeterminate' = false;
  if (isClient){
    if (isSelectAllIndeterminate) {
        selectAllCheckedState = 'indeterminate';
    } else if (isSelectAllChecked) {
        selectAllCheckedState = true;
    }
  }


  return (
    <>
      <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead padding="checkbox" className="w-[40px]">
                  <Checkbox
                    checked={selectAllCheckedState}
                    onCheckedChange={(checked) => handleSelectAll(Boolean(checked))}
                    aria-label="Select all items on this page"
                    disabled={!isClient || items.length === 0}
                  />
                </TableHead>
                <TableHead className="w-[50px]">No.</TableHead>
                <TableHead>Name</TableHead>
                <TableHead className="hidden md:table-cell">Description</TableHead>
                <TableHead className="hidden md:table-cell">Category</TableHead>
                <TableHead className="text-right md:text-left">Qty</TableHead>
                <TableHead className="hidden sm:table-cell">Unit</TableHead>
                <TableHead className="hidden lg:table-cell">Supplier</TableHead>
                <TableHead className="hidden lg:table-cell">Location</TableHead>
                <TableHead className="hidden xl:table-cell">Reorder Pt.</TableHead>
                <TableHead className="hidden lg:table-cell">Updated</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right"><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!isClient && items.length === 0 ? (
                Array(5).fill(null).map((_, index) => (
                  <TableRow key={`skeleton-item-${index}`}>
                    <TableCell padding="checkbox">
                      <Skeleton className="h-5 w-5 rounded" />
                    </TableCell>
                    <TableCell><Skeleton className="h-5 w-10 rounded" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-32 rounded" /></TableCell>
                    <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-40 rounded" /></TableCell> {/* Description Skeleton */}
                    <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-24 rounded" /></TableCell>
                    <TableCell className="text-right md:text-left"><Skeleton className="h-5 w-12 rounded" /></TableCell>
                    <TableCell className="hidden sm:table-cell"><Skeleton className="h-5 w-16 rounded" /></TableCell>
                    <TableCell className="hidden lg:table-cell"><Skeleton className="h-5 w-20 rounded" /></TableCell>
                    <TableCell className="hidden lg:table-cell"><Skeleton className="h-5 w-20 rounded" /></TableCell>
                    <TableCell className="hidden xl:table-cell"><Skeleton className="h-5 w-12 rounded" /></TableCell>
                    <TableCell className="hidden lg:table-cell"><Skeleton className="h-5 w-20 rounded" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-8 w-8 rounded" /></TableCell>
                  </TableRow>
                ))
              ) : isClient && items.length > 0 ? (
                items.map((item, index) => (
                  <TableRow key={item.id} data-state={selectedItems.includes(item.id) ? "selected" : ""}>
                    <TableCell padding="checkbox">
                      <Checkbox
                        checked={selectedItems.includes(item.id)}
                        onCheckedChange={(checked) => handleSelectSingle(item.id, Boolean(checked))}
                        aria-label={`Select item ${item.name}`}
                      />
                    </TableCell>
                    <TableCell>{startIndex + index + 1}</TableCell>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell className="hidden md:table-cell truncate max-w-xs">{item.description || '-'}</TableCell>
                    <TableCell className="hidden md:table-cell">{item.category}</TableCell>
                    <TableCell className="text-right md:text-left">{item.quantity}</TableCell>
                    <TableCell className="hidden sm:table-cell">{item.unit}</TableCell>
                    <TableCell className="hidden lg:table-cell">{item.supplier ?? 'N/A'}</TableCell>
                    <TableCell className="hidden lg:table-cell">{item.location ?? 'N/A'}</TableCell>
                    <TableCell className="hidden xl:table-cell">{item.reorderPoint}</TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <ClientOnlyDate date={item.lastUpdated} />
                    </TableCell>
                    <TableCell>
                      {item.quantity <= item.reorderPoint ? (
                        <Badge variant="destructive" className="whitespace-nowrap">Low Stock</Badge>
                      ) : (
                        <Badge variant="success" className="whitespace-nowrap">In Stock</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button aria-haspopup="true" size="icon" variant="ghost">
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Toggle menu for {item.name}</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                           <DropdownMenuItem onClick={() => onEditItem(item.id)}>
                              <FileEdit className="mr-2 h-4 w-4" />
                              Edit
                           </DropdownMenuItem>
                          <DropdownMenuItem
                            onSelect={() => handleDeleteConfirmation(item.id)}
                            className="text-destructive focus:text-destructive focus:bg-destructive/10"
                          >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={13} className="h-24 text-center"> {/* Adjusted colSpan */}
                    No inventory items found. Add one to get started.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
      </div>
      {itemAboutToBeDeleted && (
        <AlertDialog open={isDeleteItemAlertDialogOpen} onOpenChange={(isOpen) => {setIsDeleteItemAlertDialogOpen(isOpen); if(!isOpen) setItemToDeleteId(null);}}>
          <AlertDialogContent>
              <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                  This action cannot be undone. This will permanently delete "{itemAboutToBeDeleted.name}".
              </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
              <AlertDialogCancel onClick={() => {setIsDeleteItemAlertDialogOpen(false); setItemToDeleteId(null);}}>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={executeDeleteItem} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                  Delete
              </AlertDialogAction>
              </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  );
}

