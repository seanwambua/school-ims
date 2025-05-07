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
import { useInventoryStore, useUIStore } from '@/lib/store';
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


interface InventoryItemsTableProps {
  items: Item[];
  onEditItem: (itemId: string) => void;
}

export default function InventoryItemsTable({ items, onEditItem }: InventoryItemsTableProps) {
  const { deleteItem, getItemById } = useInventoryStore();
  const uiStore = useUIStore();
  const { toast } = useToast();
  const [isClient, setIsClient] = React.useState(false);

  React.useEffect(() => {
    setIsClient(true);
  }, []);

  const itemAboutToBeDeleted = uiStore.itemToDeleteId ? getItemById(uiStore.itemToDeleteId) : null;

  const handleDeleteConfirmation = (itemId: string) => {
    uiStore.openDeleteItemAlertDialog(itemId);
  };

  const executeDeleteItem = () => {
    if (itemAboutToBeDeleted) {
      deleteItem(itemAboutToBeDeleted.id);
      toast({
        title: "Item Deleted",
        description: `"${itemAboutToBeDeleted.name}" has been removed from inventory.`,
      });
      uiStore.closeDeleteItemAlertDialog();
    }
  };

  return (
    <>
      <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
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
                // Render a consistent placeholder during SSR and initial client render
                // This structure (single cell with colspan) matches the "No items found" case
                // Or use skeleton rows for better UX if preferred, but this simple text is often enough for hydration
                <TableRow>
                  <TableCell colSpan={9} className="h-24 text-center">
                    Loading inventory...
                  </TableCell>
                </TableRow>
                // Alternative: Skeleton rows (uncomment if preferred over simple text)
                // Array(3).fill(null).map((_, index) => (
                //   <TableRow key={`skeleton-row-${index}`}>
                //     <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                //     <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-24" /></TableCell>
                //     <TableCell className="text-right md:text-left"><Skeleton className="h-5 w-8" /></TableCell>
                //     <TableCell className="hidden sm:table-cell"><Skeleton className="h-5 w-12" /></TableCell>
                //     <TableCell className="hidden lg:table-cell"><Skeleton className="h-5 w-20" /></TableCell>
                //     <TableCell className="hidden xl:table-cell"><Skeleton className="h-5 w-10" /></TableCell>
                //     <TableCell className="hidden lg:table-cell"><Skeleton className="h-5 w-20" /></TableCell>
                //     <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                //     <TableCell className="text-right"><Skeleton className="h-8 w-8 rounded-sm" /></TableCell>
                //   </TableRow>
                // ))
              ) : items.length > 0 ? (
                items.map((item) => (
                  <TableRow key={item.id}>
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
                  <TableCell colSpan={9} className="h-24 text-center">
                    No inventory items found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
      </div>
      {itemAboutToBeDeleted && (
        <AlertDialog open={uiStore.isDeleteItemAlertDialogOpen} onOpenChange={(isOpen) => isOpen ? uiStore.openDeleteItemAlertDialog(uiStore.itemToDeleteId!) : uiStore.closeDeleteItemAlertDialog()}>
          <AlertDialogContent>
              <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                  This action cannot be undone. This will permanently delete "{itemAboutToBeDeleted.name}".
              </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
              <AlertDialogCancel onClick={() => uiStore.closeDeleteItemAlertDialog()}>Cancel</AlertDialogCancel>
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
