
'use client';

import * as React from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MoreHorizontal, PlusCircle, FileEdit, Trash2, Eye, CheckCircle, XCircle, ShoppingCart, FileDown, ChevronLeft, ChevronRight } from "lucide-react"; // Added ShoppingCart, FileDown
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
import type { PurchaseOrder, PurchaseOrderStatus } from "@/lib/types"; // Import PurchaseOrder type

// Mock data for Purchase Orders
const mockPurchaseOrders: PurchaseOrder[] = Array.from({ length: 25 }, (_, i) => {
    const statuses: PurchaseOrderStatus[] = ['Draft', 'Pending Approval', 'Approved', 'Ordered', 'Received', 'Cancelled'];
    const status = statuses[i % statuses.length];
    const suppliers = ['Supplier A', 'Supplier B', 'Supplier C', 'Supplier D'];
    const supplier = suppliers[i % suppliers.length];

    return {
        id: `po-${String(i + 1).padStart(3, '0')}`,
        poNumber: `PO-${String(new Date().getFullYear()).slice(-2)}${String(i + 1).padStart(4, '0')}`, // e.g., PO-240001
        dateGenerated: new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000), // Random date in last 90 days
        supplier: supplier,
        items: [ // Simplified items for mock data
            { itemId: `item-${String(i % 15 + 1).padStart(3, '0')}`, itemName: `Item ${i % 15 + 1}`, quantity: Math.floor(Math.random() * 100) + 10, unitPrice: parseFloat((Math.random() * 50 + 5).toFixed(2)) },
            ...(i % 4 === 0 ? [{ itemId: `item-${String(i % 15 + 6).padStart(3, '0')}`, itemName: `Item ${i % 15 + 6}`, quantity: Math.floor(Math.random() * 50) + 5, unitPrice: parseFloat((Math.random() * 20 + 2).toFixed(2)) }] : [])
        ],
        status: status,
        totalAmount: undefined, // Calculate dynamically if needed or store pre-calculated
        createdBy: `staff-${(i % 2) + 1}`, // Mock staff creator ID
        notes: status === 'Cancelled' ? 'Duplicate order' : (i % 6 === 0 ? 'Follow up on delivery date' : undefined),
    };
}).map(po => ({
    ...po,
    // Calculate total amount (example)
    totalAmount: po.items.reduce((sum, item) => sum + (item.quantity * (item.unitPrice ?? 0)), 0)
}));


const ITEMS_PER_PAGE = 10;

export default function PurchaseOrdersPage() {
    const [currentPage, setCurrentPage] = React.useState(1);
    const [searchTerm, setSearchTerm] = React.useState('');
    const [statusFilter, setStatusFilter] = React.useState<PurchaseOrderStatus | 'all'>('all');

    // Filtering logic
    const filteredPOs = React.useMemo(() => {
        return mockPurchaseOrders.filter(po => {
            const matchesSearch = searchTerm === '' ||
                po.poNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (po.supplier && po.supplier.toLowerCase().includes(searchTerm.toLowerCase())) ||
                po.items.some(item => item.itemName.toLowerCase().includes(searchTerm.toLowerCase()));

            const matchesStatus = statusFilter === 'all' || po.status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [searchTerm, statusFilter]);

    // Pagination logic based on filtered data
    const totalPages = Math.ceil(filteredPOs.length / ITEMS_PER_PAGE);
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    const currentPOs = filteredPOs.slice(startIndex, endIndex);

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
        setStatusFilter(value as PurchaseOrderStatus | 'all');
        setCurrentPage(1); // Reset page when filter changes
    };

    const getStatusBadgeVariant = (status: PurchaseOrderStatus) => {
        switch (status) {
            case 'Draft': return 'secondary';
            case 'Pending Approval': return 'outline';
            case 'Approved': return 'default'; // Using primary
            case 'Ordered': return 'default'; // Using primary
            case 'Received': return 'default'; // Consider success variant if available
            case 'Cancelled': return 'destructive';
            default: return 'secondary';
        }
    };

     // TODO: Implement View/Edit/Approve/Cancel/Mark Received functionality

    return (
        <>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                <h1 className="text-3xl font-bold">Purchase Orders</h1>
                <Button asChild>
                    <Link href="/purchase-orders/new"> {/* Assuming a new PO page */}
                        <PlusCircle className="mr-2 h-4 w-4" /> Create Purchase Order
                    </Link>
                </Button>
            </div>

            {/* Filters and Search */}
            <div className="flex flex-col sm:flex-row items-center gap-4 mb-6">
                <Input
                    placeholder="Search by PO No, Supplier, Item..."
                    value={searchTerm}
                    onChange={handleSearchChange}
                    className="max-w-sm"
                />
                 <Select value={statusFilter} onValueChange={handleStatusChange}>
                    <SelectTrigger className="w-full sm:w-[180px]">
                        <SelectValue placeholder="Filter by status" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Statuses</SelectItem>
                        <SelectItem value="Draft">Draft</SelectItem>
                        <SelectItem value="Pending Approval">Pending Approval</SelectItem>
                        <SelectItem value="Approved">Approved</SelectItem>
                        <SelectItem value="Ordered">Ordered</SelectItem>
                        <SelectItem value="Received">Received</SelectItem>
                        <SelectItem value="Cancelled">Cancelled</SelectItem>
                    </SelectContent>
                </Select>
                 <Button variant="outline" className="w-full sm:w-auto"> {/* TODO: Implement export */}
                    <FileDown className="mr-2 h-4 w-4" /> Export List
                 </Button>
                {/* Add date range filter if needed */}
            </div>


            {/* Purchase Orders Table */}
            <Card>
                <CardHeader>
                    <CardTitle>Purchase Order List</CardTitle>
                    <CardDescription>Manage and track all procurement orders.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>PO No</TableHead>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Supplier</TableHead>
                                    <TableHead className="hidden md:table-cell text-right">Total Amount</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right"><span className="sr-only">Actions</span></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {currentPOs.length > 0 ? (
                                    currentPOs.map((po) => (
                                        <TableRow key={po.id}>
                                            <TableCell className="font-medium">{po.poNumber}</TableCell>
                                            <TableCell>{po.dateGenerated.toLocaleDateString()}</TableCell>
                                            <TableCell>{po.supplier ?? 'N/A'}</TableCell>
                                            <TableCell className="hidden md:table-cell text-right">
                                                {po.totalAmount ? `$${po.totalAmount.toFixed(2)}` : '-'}
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant={getStatusBadgeVariant(po.status)} className="whitespace-nowrap">
                                                    {po.status}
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
                                                        {(po.status === 'Draft' || po.status === 'Pending Approval') && (
                                                            <DropdownMenuItem> {/* TODO: Link to edit page */}
                                                                <FileEdit className="mr-2 h-4 w-4" /> Edit
                                                            </DropdownMenuItem>
                                                        )}
                                                        {po.status === 'Pending Approval' && (
                                                             <DropdownMenuItem className="text-green-600 focus:text-green-700 focus:bg-green-100"> {/* TODO: Implement approve */}
                                                                <CheckCircle className="mr-2 h-4 w-4" /> Approve PO
                                                             </DropdownMenuItem>
                                                        )}
                                                        {(po.status === 'Approved' || po.status === 'Ordered') && (
                                                             <DropdownMenuItem> {/* TODO: Implement mark as ordered/received */}
                                                                 {po.status === 'Approved' ? <ShoppingCart className="mr-2 h-4 w-4" /> : <CheckCircle className="mr-2 h-4 w-4" />}
                                                                {po.status === 'Approved' ? 'Mark as Ordered' : 'Mark as Received'}
                                                             </DropdownMenuItem>
                                                        )}
                                                        {(po.status === 'Draft' || po.status === 'Pending Approval' || po.status === 'Approved') && (
                                                          <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10"> {/* TODO: Implement cancel */}
                                                              <XCircle className="mr-2 h-4 w-4" /> Cancel PO
                                                          </DropdownMenuItem>
                                                        )}
                                                        {(po.status === 'Draft') && (
                                                            <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10"> {/* TODO: Implement delete */}
                                                                <Trash2 className="mr-2 h-4 w-4" /> Delete Draft
                                                            </DropdownMenuItem>
                                                        )}
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={6} className="h-24 text-center">
                                            No purchase orders found matching your criteria.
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
