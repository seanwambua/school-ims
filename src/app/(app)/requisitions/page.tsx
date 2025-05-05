
'use client';

import * as React from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MoreHorizontal, PlusCircle, FileEdit, Trash2, Eye, CheckCircle, XCircle, ChevronLeft, ChevronRight } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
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
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Requisition, RequisitionStatus } from "@/lib/types"; // Import Requisition type

// Mock data for Requisitions
const mockRequisitions: Requisition[] = Array.from({ length: 35 }, (_, i) => {
    const statuses: RequisitionStatus[] = ['Pending', 'Approved', 'Issued', 'Rejected', 'Partially Issued'];
    const status = statuses[i % statuses.length];
    const requesterTypes: ('Teacher' | 'Staff' | 'Grade')[] = ['Teacher', 'Staff', 'Grade'];
    const requesterType = requesterTypes[i % requesterTypes.length];
    const requesterName = requesterType === 'Grade' ? `Grade ${i % 5 + 1}` : requesterType === 'Teacher' ? `Teacher ${String.fromCharCode(65 + i % 10)}` : `Staff Member ${i+1}`;

    return {
        id: `req-${String(i + 1).padStart(3, '0')}`,
        requisitionNumber: `REQ-${String(i + 1).padStart(4, '0')}`,
        requestedBy: {
            id: `${requesterType.toLowerCase()}-${i+1}`,
            name: requesterName,
            type: requesterType,
        },
        dateRequested: new Date(Date.now() - Math.random() * 60 * 24 * 60 * 60 * 1000), // Random date in last 60 days
        items: [ // Simplified items for mock data
            { itemId: `item-${String(i % 10 + 1).padStart(3, '0')}`, itemName: `Item ${i % 10 + 1}`, quantityRequested: Math.floor(Math.random() * 50) + 5 },
            ...(i % 3 === 0 ? [{ itemId: `item-${String(i % 10 + 2).padStart(3, '0')}`, itemName: `Item ${i % 10 + 2}`, quantityRequested: Math.floor(Math.random() * 20) + 1 }] : [])
        ],
        status: status,
        dateApproved: status === 'Approved' || status === 'Issued' || status === 'Partially Issued' ? new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000) : undefined,
        dateIssued: status === 'Issued' ? new Date(Date.now() - Math.random() * 15 * 24 * 60 * 60 * 1000) : undefined,
        approvedBy: status === 'Approved' || status === 'Issued' || status === 'Partially Issued' ? 'staff-admin' : undefined,
    };
});


const ITEMS_PER_PAGE = 10;

export default function RequisitionsPage() {
    const [currentPage, setCurrentPage] = React.useState(1);
    const [searchTerm, setSearchTerm] = React.useState('');
    const [statusFilter, setStatusFilter] = React.useState<RequisitionStatus | 'all'>('all');

    // Filtering logic
    const filteredRequisitions = React.useMemo(() => {
        return mockRequisitions.filter(req => {
            const matchesSearch = searchTerm === '' ||
                req.requisitionNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                req.requestedBy.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                req.items.some(item => item.itemName.toLowerCase().includes(searchTerm.toLowerCase()));

            const matchesStatus = statusFilter === 'all' || req.status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [searchTerm, statusFilter]);

    // Pagination logic based on filtered data
    const totalPages = Math.ceil(filteredRequisitions.length / ITEMS_PER_PAGE);
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    const currentRequisitions = filteredRequisitions.slice(startIndex, endIndex);

    const handlePreviousPage = () => {
        setCurrentPage((prev) => Math.max(prev - 1, 1));
    };

    const handleNextPage = () => {
        setCurrentPage((prev) => Math.min(prev + 1, totalPages));
    };

    const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(event.target.value);
        setCurrentPage(1); // Reset page when search changes
    };

     const handleStatusChange = (value: string) => {
        setStatusFilter(value as RequisitionStatus | 'all');
        setCurrentPage(1); // Reset page when filter changes
    };

    const getStatusBadgeVariant = (status: RequisitionStatus) => {
        switch (status) {
            case 'Pending': return 'secondary';
            case 'Approved': return 'outline'; // Consider a specific 'approved' variant if theme supports
            case 'Issued': return 'default'; // Using primary color for completion
            case 'Partially Issued': return 'outline'; // Similar to approved, maybe different color
            case 'Rejected': return 'destructive';
            default: return 'secondary';
        }
    };

     // TODO: Implement View/Edit/Approve/Reject/Issue functionality (e.g., using Dialogs or separate pages)

    return (
        <>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                <h1 className="text-3xl font-bold">Requisitions</h1>
                <Button asChild>
                     <Link href="/requisitions/new"> {/* Assuming a new requisition page */}
                        <PlusCircle className="mr-2 h-4 w-4" /> New Requisition
                    </Link>
                </Button>
            </div>

            {/* Filters and Search */}
            <div className="flex flex-col sm:flex-row items-center gap-4 mb-6">
                <Input
                    placeholder="Search by Req No, Requester, Item..."
                    value={searchTerm}
                    onChange={handleSearchChange}
                    className="max-w-xs"
                />
                 <Select value={statusFilter} onValueChange={handleStatusChange}>
                    <SelectTrigger className="w-full sm:w-[180px]">
                        <SelectValue placeholder="Filter by status" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Statuses</SelectItem>
                        <SelectItem value="Pending">Pending</SelectItem>
                        <SelectItem value="Approved">Approved</SelectItem>
                        <SelectItem value="Issued">Issued</SelectItem>
                        <SelectItem value="Partially Issued">Partially Issued</SelectItem>
                        <SelectItem value="Rejected">Rejected</SelectItem>
                    </SelectContent>
                </Select>
                {/* Add more filters like date range if needed */}
            </div>


            {/* Requisitions Table */}
            <Card>
                <CardHeader>
                    <CardTitle>Requisition List</CardTitle>
                    <CardDescription>Manage and track all item requests.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Req No</TableHead>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Requested By</TableHead>
                                    <TableHead className="hidden md:table-cell">Items</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right"><span className="sr-only">Actions</span></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {currentRequisitions.length > 0 ? (
                                    currentRequisitions.map((req) => (
                                        <TableRow key={req.id}>
                                            <TableCell className="font-medium">{req.requisitionNumber}</TableCell>
                                            <TableCell>{req.dateRequested.toLocaleDateString()}</TableCell>
                                            <TableCell>{req.requestedBy.name} ({req.requestedBy.type})</TableCell>
                                            <TableCell className="hidden md:table-cell">
                                                {req.items.length > 1 ? `${req.items[0].itemName} + ${req.items.length - 1} more` : req.items[0]?.itemName || 'N/A'}
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant={getStatusBadgeVariant(req.status)} className="whitespace-nowrap">
                                                    {req.status}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button aria-haspopup="true" size="icon" variant="ghost">
                                                            <MoreHorizontal className="h-4 w-4" />
                                                            <span className="sr-only">Toggle menu</span>
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                        <DropdownMenuItem> {/* TODO: Link to view page */}
                                                            <Eye className="mr-2 h-4 w-4" /> View Details
                                                        </DropdownMenuItem>
                                                        {req.status === 'Pending' && (
                                                            <>
                                                               <DropdownMenuItem> {/* TODO: Implement edit */}
                                                                    <FileEdit className="mr-2 h-4 w-4" /> Edit
                                                                </DropdownMenuItem>
                                                                 <DropdownMenuSeparator />
                                                                 <DropdownMenuItem className="text-green-600 focus:text-green-700 focus:bg-green-100"> {/* TODO: Implement approve */}
                                                                    <CheckCircle className="mr-2 h-4 w-4" /> Approve
                                                                 </DropdownMenuItem>
                                                                 <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10"> {/* TODO: Implement reject */}
                                                                     <XCircle className="mr-2 h-4 w-4" /> Reject
                                                                 </DropdownMenuItem>
                                                            </>
                                                        )}
                                                         {req.status === 'Approved' && (
                                                            <>
                                                               <DropdownMenuSeparator />
                                                                <DropdownMenuItem> {/* TODO: Link to issue page/modal */}
                                                                    <Truck className="mr-2 h-4 w-4" /> Issue Items
                                                                </DropdownMenuItem>
                                                            </>
                                                        )}
                                                        {(req.status === 'Pending' || req.status === 'Rejected') && (
                                                          <>
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10"> {/* TODO: Implement delete */}
                                                                <Trash2 className="mr-2 h-4 w-4" /> Delete
                                                            </DropdownMenuItem>
                                                          </>
                                                        )}
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={6} className="h-24 text-center">
                                            No requisitions found matching your criteria.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>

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
        </>
    );
}
