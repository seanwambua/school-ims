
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
import { useInventoryStore } from '@/lib/store';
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


interface InventoryItemsTableProps {
  items: Item[];
  onEditItem: (itemId: string) => void;
  selectedItems: string[];
  onSelectedItemsChange: (selectedIds: string[]) => void;
}

export default function InventoryItemsTable({ items, onEditItem, selectedItems, onSelectedItemsChange }: InventoryItemsTableProps) {
  const { deleteItem, getItemById } = useInventoryStore();
  const { toast } = useToast();
  const [isClient, setIsClient] = React.useState(false);

  const [isDeleteItemAlertDialogOpen, setIsDeleteItemAlertDialogOpen] = React.useState(false);
  const [itemToDeleteId, setItemToDeleteId] = React.useState<string | null>(null);

  React.useEffect(() => {
    setIsClient(true);
  }, []);

  const itemAboutToBeDeleted = itemToDeleteId ? getItemById(itemToDeleteId) : null;

  const handleDeleteConfirmation = (itemId: string) => {
    setItemToDeleteId(itemId);
    setIsDeleteItemAlertDialogOpen(true);
  };

  const executeDeleteItem = () => {
    if (itemAboutToBeDeleted) {
      deleteItem(itemAboutToBeDeleted.id);
      toast({
        title: "Item Deleted",
        description: `"${itemAboutToBeDeleted.name}" has been removed from inventory.`,
      });
      setIsDeleteItemAlertDialogOpen(false);
      setItemToDeleteId(null);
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
  if (isSelectAllIndeterminate) {
    selectAllCheckedState = 'indeterminate';
  } else if (isSelectAllChecked) {
    selectAllCheckedState = true;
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
                  />
                </TableHead>
                <TableHead>Name</TableHead>
                <TableHead className="hidden md:table-cell">Category</TableHead>
                <TableHead className="text-right md:text-left">Qty</TableHead>
                <TableHead className="hidden sm:table-cell">Unit</TableHead>
                <TableHead className="hidden lg:table-cell">Location</TableHead>
                <TableHead className="hidden xl:table-cell">Reorder Pt.</TableHead>
                <TableHead className="hidden lg:table-cell">Updated</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right"><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!isClient ? ( 
                Array(5).fill(null).map((_, index) => (
                  <TableRow key={`skeleton-item-${index}`}>
                    <TableCell padding="checkbox"> {/*Ensured padding prop matches actual cell */}
                      <Skeleton className="h-5 w-5 rounded" />
                    </TableCell>
                    <TableCell><Skeleton className="h-5 w-32 rounded" /></TableCell>
                    <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-24 rounded" /></TableCell>
                    <TableCell className="text-right md:text-left"><Skeleton className="h-5 w-12 rounded" /></TableCell>
                    <TableCell className="hidden sm:table-cell"><Skeleton className="h-5 w-16 rounded" /></TableCell>
                    <TableCell className="hidden lg:table-cell"><Skeleton className="h-5 w-20 rounded" /></TableCell>
                    <TableCell className="hidden xl:table-cell"><Skeleton className="h-5 w-12 rounded" /></TableCell>
                    <TableCell className="hidden lg:table-cell"><Skeleton className="h-5 w-20 rounded" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-8 w-8 rounded" /></TableCell>
                  </TableRow>
                ))
              ) : items.length > 0 ? (
                items.map((item) => (
                  <TableRow key={item.id} data-state={selectedItems.includes(item.id) ? "selected" : ""}>
                    <TableCell padding="checkbox">
                      <Checkbox
                        checked={selectedItems.includes(item.id)}
                        onCheckedChange={(checked) => handleSelectSingle(item.id, Boolean(checked))}
                        aria-label={`Select item ${item.name}`}
                      />
                    </TableCell>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell className="hidden md:table-cell">{item.category}</TableCell>
                    <TableCell className="text-right md:text-left">{item.quantity}</TableCell>
                    <TableCell className="hidden sm:table-cell">{item.unit}</TableCell>
                    <TableCell className="hidden lg:table-cell">{item.location ?? 'N/A'}</TableCell>
                    <TableCell className="hidden xl:table-cell">{item.reorderPoint}</TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <ClientOnlyDate date={item.lastUpdated} />
                    </TableCell>
                    <TableCell>
                      {item.quantity <= item.reorderPoint ? (
                        <Badge variant="destructive" className="whitespace-nowrap">Low Stock</Badge>
                      ) : (
                        <Badge variant="secondary" className="whitespace-nowrap">In Stock</Badge>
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
                  <TableCell colSpan={10} className="h-24 text-center">
                    No inventory items found.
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

