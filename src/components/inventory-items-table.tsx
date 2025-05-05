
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

interface InventoryItemsTableProps {
  items: Item[];
}

export default function InventoryItemsTable({ items }: InventoryItemsTableProps) {
  // TODO: Implement Edit/Delete item functionality

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead className="hidden md:table-cell">Category</TableHead>
          <TableHead>Quantity</TableHead>
          <TableHead className="hidden sm:table-cell">Unit</TableHead>
          <TableHead className="hidden md:table-cell">Location</TableHead>
          <TableHead className="hidden lg:table-cell">Reorder Pt.</TableHead> {/* Abbreviated */}
          <TableHead className="hidden xl:table-cell">Last Updated</TableHead>
          <TableHead>Status</TableHead>
          <TableHead><span className="sr-only">Actions</span></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.length > 0 ? (
          items.map((item) => (
            <TableRow key={item.id}>
              <TableCell className="font-medium">{item.name}</TableCell>
              <TableCell className="hidden md:table-cell">{item.category}</TableCell>
              <TableCell>{item.quantity}</TableCell>
              <TableCell className="hidden sm:table-cell">{item.unit}</TableCell>
              <TableCell className="hidden md:table-cell">{item.location ?? 'N/A'}</TableCell>
              <TableCell className="hidden lg:table-cell">{item.reorderPoint}</TableCell>
              <TableCell className="hidden xl:table-cell">
                {item.lastUpdated.toLocaleDateString()}
              </TableCell>
              <TableCell>
                {item.quantity <= item.reorderPoint ? (
                  <Badge variant="destructive">Low Stock</Badge>
                ) : (
                  <Badge variant="secondary">In Stock</Badge>
                )}
              </TableCell>
              <TableCell>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button aria-haspopup="true" size="icon" variant="ghost">
                      <MoreHorizontal className="h-4 w-4" />
                      <span className="sr-only">Toggle menu</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                     <DropdownMenuItem>
                        <FileEdit className="mr-2 h-4 w-4" />
                        Edit
                     </DropdownMenuItem>
                    <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10">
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
              No inventory items found for this page.
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}
