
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
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
// Link is no longer needed for edit action, but might be for view details in future
import { ClientOnlyDate } from '@/components/client-only-date';

interface InventoryItemsTableProps {
  items: Item[];
  onEditItem: (item: Item) => void; // Callback to open edit dialog
}

export default function InventoryItemsTable({ items, onEditItem }: InventoryItemsTableProps) {
  const { deleteItem } = useInventoryStore();
  const { toast } = useToast();

  const handleDeleteItem = (itemId: string) => {
    const itemToDelete = items.find(it => it.id === itemId);
    deleteItem(itemId);
    toast({
      title: "Item Deleted",
      description: `"${itemToDelete?.name}" has been removed from inventory.`,
    });
  };

  return (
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
            {items.length > 0 ? (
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
                         <DropdownMenuItem onClick={() => onEditItem(item)}>
                            <FileEdit className="mr-2 h-4 w-4" />
                            Edit
                         </DropdownMenuItem>
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive focus:text-destructive focus:bg-destructive/10">
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete
                                </DropdownMenuItem>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This action cannot be undone. This will permanently delete "{item.name}".
                                </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDeleteItem(item.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                    Delete
                                </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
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
  );
}
