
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
    <div className="overflow-x-auto"> {/* Make table horizontally scrollable on small screens */}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead className="hidden md:table-cell">Category</TableHead>
              <TableHead className="text-right md:text-left">Qty</TableHead> {/* Adjusted alignment */}
              <TableHead className="hidden sm:table-cell">Unit</TableHead>
              <TableHead className="hidden lg:table-cell">Location</TableHead> {/* Show location earlier */}
              <TableHead className="hidden xl:table-cell">Reorder Pt.</TableHead> {/* Show only on XL */}
              <TableHead className="hidden lg:table-cell">Updated</TableHead> {/* Show last updated on Large */}
              <TableHead>Status</TableHead>
              <TableHead className="text-right"><span className="sr-only">Actions</span></TableHead> {/* Align actions right */}
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length > 0 ? (
              items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell className="hidden md:table-cell">{item.category}</TableCell>
                  <TableCell className="text-right md:text-left">{item.quantity}</TableCell> {/* Adjusted alignment */}
                  <TableCell className="hidden sm:table-cell">{item.unit}</TableCell>
                  <TableCell className="hidden lg:table-cell">{item.location ?? 'N/A'}</TableCell> {/* Show location earlier */}
                  <TableCell className="hidden xl:table-cell">{item.reorderPoint}</TableCell> {/* Show only on XL */}
                  <TableCell className="hidden lg:table-cell"> {/* Show last updated on Large */}
                    {item.lastUpdated.toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    {item.quantity <= item.reorderPoint ? (
                      <Badge variant="destructive" className="whitespace-nowrap">Low Stock</Badge>
                    ) : (
                      <Badge variant="secondary" className="whitespace-nowrap">In Stock</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right"> {/* Align actions right */}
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
                <TableCell colSpan={9} className="h-24 text-center"> {/* Adjusted colSpan */}
                  No inventory items found for this page.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
    </div>
  );
}
