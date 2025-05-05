import Link from 'next/link';
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MoreHorizontal, PlusCircle, FileEdit, Trash2 } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Item, StorageLocation } from "@/lib/types"; // Import the Item and StorageLocation types

// Mock data based on the Item type with location
const mockInventoryItems: Item[] = [
  {
    id: "item-001",
    name: "A4 Exercise Books",
    category: "Stationery",
    quantity: 150,
    unit: "pieces",
    reorderPoint: 50,
    location: "Main Store - Shelf A1",
    lastUpdated: new Date("2024-07-20T10:00:00Z"),
    supplier: "Kasuku Paper Ltd",
  },
  {
    id: "item-002",
    name: "Blue Ballpoint Pens",
    category: "Stationery",
    quantity: 300,
    unit: "pieces",
    reorderPoint: 100,
    location: "Main Store - Shelf A2",
    lastUpdated: new Date("2024-07-21T14:30:00Z"),
  },
  {
    id: "item-003",
    name: "Whiteboard Markers (Black)",
    category: "Stationery",
    quantity: 45, // Below reorder point
    unit: "pieces",
    reorderPoint: 50,
    location: "Staff Room Cabinet",
    lastUpdated: new Date("2024-07-15T09:15:00Z"),
    supplier: "OfficeMart",
  },
  {
    id: "item-004",
    name: "Hand Soap",
    category: "Cleaning Supplies",
    quantity: 25,
    unit: "liters",
    reorderPoint: 10,
    location: "Cleaning Closet",
    lastUpdated: new Date("2024-07-22T11:00:00Z"),
  },
  {
    id: "item-005",
    name: "Projector Lamp",
    category: "IT Equipment",
    quantity: 5,
    unit: "pieces",
    reorderPoint: 2,
    location: "IT Office",
    lastUpdated: new Date("2024-06-30T16:45:00Z"),
    supplier: "TechGadgets Inc.",
  },
  {
    id: "item-006",
    name: "Stapler",
    category: "Stationery",
    quantity: 20,
    unit: "pieces",
    reorderPoint: 5,
    location: "Admin Office Desk",
    lastUpdated: new Date("2024-07-18T08:00:00Z"),
  },
];

// Mock data for Storage Locations
const mockStorageLocations: StorageLocation[] = [
    { id: "loc-001", name: "Main Store - Shelf A1", description: "Top shelf for exercise books" },
    { id: "loc-002", name: "Main Store - Shelf A2", description: "Pens and pencils" },
    { id: "loc-003", name: "Staff Room Cabinet", description: "Markers and teaching aids" },
    { id: "loc-004", name: "Cleaning Closet", description: "Ground floor, near washrooms" },
    { id: "loc-005", name: "IT Office", description: "Spare parts and consumables" },
    { id: "loc-006", name: "Admin Office Desk", description: "Common office supplies" },
];

// TODO: Implement Add/Edit/Delete functionality for locations (e.g., using Dialogs)


export default function InventoryPage() {
  const items = mockInventoryItems; // Use mock data for now
  const locations = mockStorageLocations; // Use mock data for now

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">Inventory</h1>
        <Button asChild>
          <Link href="/inventory/add"> {/* Assuming an add item page exists */}
            <PlusCircle className="mr-2 h-4 w-4" /> Add Item
          </Link>
        </Button>
      </div>

      {/* TODO: Add Filters/Search Bar here */}
      {/* <div className="mb-4">...</div> */}

      {/* Inventory Items Table */}
      <Card className="mb-8">
        <CardHeader>
            <CardTitle>Current Stock</CardTitle>
            <CardDescription>List of all items currently in stock.</CardDescription>
        </CardHeader>
        <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead className="hidden md:table-cell">Category</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead className="hidden sm:table-cell">Unit</TableHead>
                  <TableHead className="hidden md:table-cell">Location</TableHead> {/* Added Location Header */}
                  <TableHead className="hidden lg:table-cell">Reorder Point</TableHead>
                  <TableHead className="hidden xl:table-cell">Last Updated</TableHead> {/* Changed breakpoint */}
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
                      <TableCell className="hidden md:table-cell">{item.location ?? 'N/A'}</TableCell> {/* Added Location Cell */}
                      <TableCell className="hidden lg:table-cell">{item.reorderPoint}</TableCell>
                      <TableCell className="hidden xl:table-cell"> {/* Changed breakpoint */}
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
                    <TableCell colSpan={9} className="h-24 text-center"> {/* Updated colSpan */}
                      No inventory items found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
        </CardContent>
      </Card>


       {/* TODO: Add Pagination if needed */}
       {/* <div className="mt-4">...</div> */}


      {/* Storage Locations Section */}
       <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                 <div>
                    <CardTitle>Storage Locations</CardTitle>
                    <CardDescription>Manage where items are stored.</CardDescription>
                 </div>
                 <Button size="sm"> {/* TODO: Implement add location functionality */}
                    <PlusCircle className="mr-2 h-4 w-4" /> Add Location
                 </Button>
            </CardHeader>
            <CardContent>
                 <Table>
                     <TableHeader>
                         <TableRow>
                             <TableHead>Name</TableHead>
                             <TableHead>Description</TableHead>
                             <TableHead><span className="sr-only">Actions</span></TableHead>
                         </TableRow>
                     </TableHeader>
                     <TableBody>
                         {locations.length > 0 ? (
                            locations.map((location) => (
                                <TableRow key={location.id}>
                                    <TableCell className="font-medium">{location.name}</TableCell>
                                    <TableCell>{location.description ?? '-'}</TableCell>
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
            </CardContent>
       </Card>

    </>
  );
}
