
'use client'; // Add 'use client' because we need state for pagination

import * as React from 'react'; // Import React
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MoreHorizontal, PlusCircle, FileEdit, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Item, StorageLocation } from "@/lib/types";
import InventoryItemsTable from '@/components/inventory-items-table'; // Import the new component
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// Mock data (assuming it could be larger)
const mockInventoryItems: Item[] = Array.from({ length: 105 }, (_, i) => ({ // Generate 105 items for testing pagination
  id: `item-${String(i + 1).padStart(3, '0')}`,
  name: `Item Name ${i + 1}`,
  category: i % 3 === 0 ? "Stationery" : i % 3 === 1 ? "Cleaning Supplies" : "IT Equipment",
  quantity: Math.floor(Math.random() * 200) + 1,
  unit: "pieces",
  reorderPoint: 50,
  location: `Shelf ${String.fromCharCode(65 + (i % 5))}${Math.ceil((i + 1) / 5)}`,
  lastUpdated: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000), // Random date in last 30 days
  supplier: `Supplier ${String.fromCharCode(65 + (i % 4))}`,
}));


// Mock data for Storage Locations
const mockStorageLocations: StorageLocation[] = [
    { id: "loc-001", name: "Main Store - Shelf A1", description: "Top shelf for exercise books" },
    { id: "loc-002", name: "Main Store - Shelf A2", description: "Pens and pencils" },
    { id: "loc-003", name: "Staff Room Cabinet", description: "Markers and teaching aids" },
    { id: "loc-004", name: "Cleaning Closet", description: "Ground floor, near washrooms" },
    { id: "loc-005", name: "IT Office", description: "Spare parts and consumables" },
    { id: "loc-006", name: "Admin Office Desk", description: "Common office supplies" },
];

const ITEMS_PER_PAGE = 10; // Number of items to show per page

export default function InventoryPage() {
  const [currentPage, setCurrentPage] = React.useState(1);
  const items = mockInventoryItems; // Use mock data
  const locations = mockStorageLocations; // Use mock data for now

  // Calculate pagination
  const totalPages = Math.ceil(items.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentItems = items.slice(startIndex, endIndex);

  const handlePreviousPage = () => {
    setCurrentPage((prev) => Math.max(prev - 1, 1));
  };

  const handleNextPage = () => {
    setCurrentPage((prev) => Math.min(prev + 1, totalPages));
  };


  // TODO: Implement Add/Edit/Delete functionality for locations (e.g., using Dialogs)
  // TODO: Implement Add/Edit/Delete functionality for items

  return (
    <>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <h1 className="text-3xl font-bold">Inventory</h1>
        <Button asChild>
          <Link href="/inventory/add"> {/* Assuming an add item page exists */}
            <PlusCircle className="mr-2 h-4 w-4" /> Add Item
          </Link>
        </Button>
      </div>

      {/* TODO: Add Filters/Search Bar here */}
      {/* <div className="mb-4">...</div> */}

      {/* Inventory Items Table Section */}
      <Card className="mb-6 md:mb-8">
        <CardHeader>
            <CardTitle>Current Stock</CardTitle>
            <CardDescription>List of all items currently in stock.</CardDescription>
        </CardHeader>
        <CardContent>
            <InventoryItemsTable items={currentItems} />
             {/* Pagination Controls */}
             {totalPages > 1 && (
                <div className="flex flex-col sm:flex-row items-center justify-between space-y-2 sm:space-y-0 pt-4">
                    <span className="text-sm text-muted-foreground mb-2 sm:mb-0">
                        Page {currentPage} of {totalPages}
                    </span>
                    <div className="flex space-x-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handlePreviousPage}
                            disabled={currentPage === 1}
                        >
                            <ChevronLeft className="h-4 w-4 md:mr-1" />
                            <span className="hidden md:inline">Previous</span>
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleNextPage}
                            disabled={currentPage === totalPages}
                        >
                            <span className="hidden md:inline">Next</span>
                             <ChevronRight className="h-4 w-4 md:ml-1" />
                        </Button>
                    </div>
                </div>
             )}
        </CardContent>
      </Card>


      {/* Storage Locations Section */}
       <Card>
            <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between space-y-2 sm:space-y-0 pb-2">
                 <div>
                    <CardTitle>Storage Locations</CardTitle>
                    <CardDescription>Manage where items are stored.</CardDescription>
                 </div>
                 <Button size="sm" className="w-full sm:w-auto"> {/* TODO: Implement add location functionality */}
                    <PlusCircle className="mr-2 h-4 w-4" /> Add Location
                 </Button>
            </CardHeader>
            <CardContent>
                 <Table>
                     <TableHeader>
                         <TableRow>
                             <TableHead>Name</TableHead>
                             <TableHead className="hidden sm:table-cell">Description</TableHead>
                             <TableHead className="text-right"><span className="sr-only">Actions</span></TableHead>
                         </TableRow>
                     </TableHeader>
                     <TableBody>
                         {locations.length > 0 ? (
                            locations.map((location) => (
                                <TableRow key={location.id}>
                                    <TableCell className="font-medium">{location.name}</TableCell>
                                    <TableCell className="hidden sm:table-cell">{location.description ?? '-'}</TableCell>
                                    <TableCell className="text-right">
                                         <DropdownMenu>
                                             <DropdownMenuTrigger asChild>
                                                <Button aria-haspopup="true" size="icon" variant="ghost">
                                                 <MoreHorizontal className="h-4 w-4" />
                                                 <span className="sr-only">Toggle location menu</span>
                                                </Button>
                                             </DropdownMenuTrigger>
                                             <DropdownMenuContent align="end">
                                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                 <DropdownMenuItem> {/* TODO: Implement edit location */}
                                                    <FileEdit className="mr-2 h-4 w-4" />
                                                    Edit
                                                 </DropdownMenuItem>
                                                <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10"> {/* TODO: Implement delete location */}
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
                                 <TableCell colSpan={3} className="h-24 text-center">
                                    No storage locations defined.
                                 </TableCell>
                            </TableRow>
                         )}
                     </TableBody>
                 </Table>
                 {/* Consider adding pagination for locations if needed */}
            </CardContent>
       </Card>

    </>
  );
}
