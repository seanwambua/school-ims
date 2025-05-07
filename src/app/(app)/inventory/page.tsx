
'use client';

import * as React from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MoreHorizontal, PlusCircle, FileEdit, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import InventoryItemsTable from '@/components/inventory-items-table';
import { useInventoryStore } from '@/lib/store';
import { useToast } from '@/hooks/use-toast';
import type { StorageLocation } from '@/lib/types'; // Import StorageLocation

const ITEMS_PER_PAGE = 10;

export default function InventoryPage() {
  const { toast } = useToast();
  const { items, locations, addLocation, deleteLocation, updateLocation, getLocationById } = useInventoryStore();
  const [currentPage, setCurrentPage] = React.useState(1);

  const [isAddLocationDialogOpen, setIsAddLocationDialogOpen] = React.useState(false);
  const [newLocationName, setNewLocationName] = React.useState('');
  const [newLocationDesc, setNewLocationDesc] = React.useState('');

  const [isEditLocationDialogOpen, setIsEditLocationDialogOpen] = React.useState(false);
  const [editingLocation, setEditingLocation] = React.useState<StorageLocation | undefined>(undefined);
  const [editLocationName, setEditLocationName] = React.useState('');
  const [editLocationDesc, setEditLocationDesc] = React.useState('');


  // Calculate pagination for items
  const totalItemPages = Math.ceil(items.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentItems = items.slice(startIndex, endIndex);

  const handlePreviousPage = () => {
    setCurrentPage((prev) => Math.max(prev - 1, 1));
  };

  const handleNextPage = () => {
    setCurrentPage((prev) => Math.min(prev + 1, totalItemPages));
  };

  const handleAddLocation = () => {
    if (!newLocationName.trim()) {
      toast({ title: "Error", description: "Location name cannot be empty.", variant: "destructive" });
      return;
    }
    addLocation({ name: newLocationName, description: newLocationDesc });
    toast({ title: "Location Added", description: `"${newLocationName}" has been added.` });
    setNewLocationName('');
    setNewLocationDesc('');
    setIsAddLocationDialogOpen(false);
  };

  const handleDeleteLocation = (locationId: string) => {
    const locToDelete = locations.find(l => l.id === locationId);
    deleteLocation(locationId);
    toast({ title: "Location Deleted", description: `"${locToDelete?.name}" has been removed.` });
  };

  const openEditLocationDialog = (locationId: string) => {
    const locationToEdit = getLocationById(locationId); // Use dedicated getter from store
    if (locationToEdit) {
        setEditingLocation(locationToEdit);
        setEditLocationName(locationToEdit.name);
        setEditLocationDesc(locationToEdit.description || '');
        setIsEditLocationDialogOpen(true);
    }
  };

  const handleUpdateLocation = () => {
    if (!editingLocation) return;
    if (!editLocationName.trim()) {
        toast({ title: "Error", description: "Location name cannot be empty.", variant: "destructive" });
        return;
    }
    updateLocation({ ...editingLocation, name: editLocationName, description: editLocationDesc });
    toast({ title: "Location Updated", description: `"${editLocationName}" has been updated.` });
    setIsEditLocationDialogOpen(false);
    setEditingLocation(undefined);
  };


  return (
    <>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <h1 className="text-3xl font-bold">Inventory</h1>
        <Button asChild>
          <Link href="/inventory/add">
            <PlusCircle className="mr-2 h-4 w-4" /> Add Item
          </Link>
        </Button>
      </div>

      <Card className="mb-6 md:mb-8">
        <CardHeader>
            <CardTitle>Current Stock</CardTitle>
            <CardDescription>List of all items currently in stock.</CardDescription>
        </CardHeader>
        <CardContent>
            <InventoryItemsTable items={currentItems} />
             {totalItemPages > 1 && (
                <div className="flex flex-col sm:flex-row items-center justify-between space-y-2 sm:space-y-0 pt-4">
                    <span className="text-sm text-muted-foreground mb-2 sm:mb-0">
                        Page {currentPage} of {totalItemPages}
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
                            disabled={currentPage === totalItemPages}
                        >
                            <span className="hidden md:inline">Next</span>
                             <ChevronRight className="h-4 w-4 md:ml-1" />
                        </Button>
                    </div>
                </div>
             )}
        </CardContent>
      </Card>

       <Card>
            <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between space-y-2 sm:space-y-0 pb-2">
                 <div>
                    <CardTitle>Storage Locations</CardTitle>
                    <CardDescription>Manage where items are stored.</CardDescription>
                 </div>
                 <Dialog open={isAddLocationDialogOpen} onOpenChange={setIsAddLocationDialogOpen}>
                    <DialogTrigger asChild>
                        <Button size="sm" className="w-full sm:w-auto">
                            <PlusCircle className="mr-2 h-4 w-4" /> Add Location
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[425px]">
                        <DialogHeader>
                        <DialogTitle>Add New Location</DialogTitle>
                        <DialogDescription>
                            Enter the details for the new storage location.
                        </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="location-name" className="text-right">
                            Name *
                            </Label>
                            <Input
                            id="location-name"
                            value={newLocationName}
                            onChange={(e) => setNewLocationName(e.target.value)}
                            className="col-span-3"
                            placeholder="e.g., Science Lab - Cabinet 1"
                            />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="location-desc" className="text-right">
                            Description
                            </Label>
                            <Input
                            id="location-desc"
                            value={newLocationDesc}
                            onChange={(e) => setNewLocationDesc(e.target.value)}
                            className="col-span-3"
                            placeholder="Optional details"
                            />
                        </div>
                        </div>
                        <DialogFooter>
                          <DialogClose asChild>
                            <Button type="button" variant="outline">Cancel</Button>
                          </DialogClose>
                          <Button type="button" onClick={handleAddLocation}>Add Location</Button>
                        </DialogFooter>
                    </DialogContent>
                 </Dialog>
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
                                                 <DropdownMenuItem onClick={() => openEditLocationDialog(location.id)}>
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
                                                            This action cannot be undone. Deleting "{location.name}" will remove it permanently.
                                                            Items currently assigned to this location will need to be updated.
                                                        </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => handleDeleteLocation(location.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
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
                                 <TableCell colSpan={3} className="h-24 text-center">
                                    No storage locations defined. Add one to get started.
                                 </TableCell>
                            </TableRow>
                         )}
                     </TableBody>
                 </Table>
            </CardContent>
       </Card>

        {/* Edit Location Dialog */}
        <Dialog open={isEditLocationDialogOpen} onOpenChange={setIsEditLocationDialogOpen}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                <DialogTitle>Edit Location</DialogTitle>
                <DialogDescription>
                    Update the details for "{editingLocation?.name}".
                </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="edit-location-name" className="text-right">
                    Name *
                    </Label>
                    <Input
                    id="edit-location-name"
                    value={editLocationName}
                    onChange={(e) => setEditLocationName(e.target.value)}
                    className="col-span-3"
                    />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="edit-location-desc" className="text-right">
                    Description
                    </Label>
                    <Input
                    id="edit-location-desc"
                    value={editLocationDesc}
                    onChange={(e) => setEditLocationDesc(e.target.value)}
                    className="col-span-3"
                    />
                </div>
                </div>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button type="button" variant="outline" onClick={() => setEditingLocation(undefined)}>Cancel</Button>
                  </DialogClose>
                  <Button type="button" onClick={handleUpdateLocation}>Save Changes</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    </>
  );
}

