
'use client';

import * as React from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MoreHorizontal, PlusCircle, FileEdit, Trash2, Eye, CheckCircle, XCircle, ShoppingCart, FileDown, ChevronLeft, ChevronRight } from "lucide-react";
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
import { usePurchaseOrderStore, useInventoryStore } from '@/lib/store';
import type { PurchaseOrder, PurchaseOrderStatus } from "@/lib/types";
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
import { Skeleton } from '@/components/ui/skeleton';

const ITEMS_PER_PAGE = 10;

export default function PurchaseOrdersPage() {
    const { toast } = useToast();
    const { purchaseOrders, updatePurchaseOrderStatus, deletePurchaseOrder, getPurchaseOrderById } = usePurchaseOrderStore();
    const { updateItem: updateInventoryItem, getItemById: getInventoryItemById } = useInventoryStore(); 
    
    const [currentPage, setCurrentPage] = React.useState(1);
    const [searchTerm, setSearchTerm] = React.useState('');
    const [statusFilter, setStatusFilter] = React.useState<PurchaseOrderStatus | 'all'>('all');
    const [isClient, setIsClient] = React.useState(false);

    // Local state for delete PO alert dialog
    const [isDeletePurchaseOrderAlertDialogOpen, setIsDeletePurchaseOrderAlertDialogOpen] = React.useState(false);
    const [purchaseOrderToDeleteId, setPurchaseOrderToDeleteId] = React.useState<string | null>(null);

    React.useEffect(() => {
      setIsClient(true);
    }, []);
    
    const poAboutToBeDeleted = purchaseOrderToDeleteId ? getPurchaseOrderById(purchaseOrderToDeleteId) : null;


    const filteredPOs = React.useMemo(() => {
        return purchaseOrders.filter(po => {
            const matchesSearch = searchTerm === '' ||
                po.poNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (po.supplier && po.supplier.toLowerCase().includes(searchTerm.toLowerCase())) ||
                po.items.some(item => item.itemName.toLowerCase().includes(searchTerm.toLowerCase()));

            const matchesStatus = statusFilter === 'all' || po.status === statusFilter;

            return matchesSearch && matchesStatus;
        }).sort((a,b) => new Date(b.dateGenerated).getTime() - new Date(a.dateGenerated).getTime());
    }, [purchaseOrders, searchTerm, statusFilter]);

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
        setCurrentPage(1);
    };

     const handleStatusChange = (value: string) => {
        setStatusFilter(value as PurchaseOrderStatus | 'all');
        setCurrentPage(1);
    };

    const getStatusBadgeVariant = (status: PurchaseOrderStatus) => {
        switch (status) {
            case 'Draft': return 'secondary';
            case 'Pending Approval': return 'outline';
            case 'Approved': return 'default';
            case 'Ordered': return 'default';
            case 'Received': return 'default';
            case 'Cancelled': return 'destructive';
            default: return 'secondary';
        }
    };

    const handleApprovePO = (poId: string) => {
        updatePurchaseOrderStatus(poId, 'Approved');
        toast({title: "PO Approved", description: `Purchase Order ${purchaseOrders.find(p=>p.id === poId)?.poNumber} is now Approved.`});
    };

    const handleMarkAsOrdered = (poId: string) => {
        updatePurchaseOrderStatus(poId, 'Ordered');
         toast({title: "PO Ordered", description: `Purchase Order ${purchaseOrders.find(p=>p.id === poId)?.poNumber} marked as Ordered.`});
    };
    
    const handleMarkAsReceived = (poId: string) => {
        const po = purchaseOrders.find(p => p.id === poId);
        if (po) {
            po.items.forEach(orderItem => {
                const stockItem = getInventoryItemById(orderItem.itemId);
                if (stockItem) {
                    updateInventoryItem({
                        ...stockItem,
                        quantity: stockItem.quantity + orderItem.quantity,
                    });
                } else {
                     console.warn(`Item ${orderItem.itemName} (ID: ${orderItem.itemId}) not found in inventory during PO receiving.`);
                }
            });
            updatePurchaseOrderStatus(poId, 'Received');
            toast({title: "PO Received", description: `Items for PO ${po.poNumber} received and stock updated.`});
        }
    };

    const handleCancelPO = (poId: string) => {
        updatePurchaseOrderStatus(poId, 'Cancelled');
         toast({title: "PO Cancelled", description: `Purchase Order ${purchaseOrders.find(p=>p.id === poId)?.poNumber} has been Cancelled.`, variant: "destructive"});
    };

    const handleDeleteDraftConfirmation = (poId: string) => {
        setPurchaseOrderToDeleteId(poId);
        setIsDeletePurchaseOrderAlertDialogOpen(true);
    };

    const executeDeleteDraft = () => {
        if (poAboutToBeDeleted) {
            deletePurchaseOrder(poAboutToBeDeleted.id);
            toast({title: "Draft Deleted", description: `PO Draft ${poAboutToBeDeleted.poNumber} has been deleted.`});
            setIsDeletePurchaseOrderAlertDialogOpen(false);
            setPurchaseOrderToDeleteId(null);
        }
    };

    return (
        <>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                <h1 className="text-3xl font-bold">Purchase Orders</h1>
                <Button asChild>
                    <Link href="/purchase-orders/new">
                        <PlusCircle className="mr-2 h-4 w-4" /> Create Purchase Order
                    </Link>
                </Button>
            </div>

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
                 <Button variant="outline" className="w-full sm:w-auto">
                    <FileDown className="mr-2 h-4 w-4" /> Export List
                 </Button>
            </div>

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
                                            <TableCell><ClientOnlyDate date={po.dateGenerated} /></TableCell>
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
                                                        <DropdownMenuItem>
                                                            <Eye className="mr-2 h-4 w-4" /> View Details
                                                        </DropdownMenuItem>
                                                        {(po.status === 'Draft' || po.status === 'Pending Approval') && (
                                                            <DropdownMenuItem asChild>
                                                                <Link href={`/purchase-orders/edit/${po.id}`}>
                                                                    <FileEdit className="mr-2 h-4 w-4" /> Edit
                                                                </Link>
                                                            </DropdownMenuItem>
                                                        )}
                                                        {po.status === 'Pending Approval' && (
                                                             <DropdownMenuItem onClick={() => handleApprovePO(po.id)} className="text-green-600 focus:text-green-700 focus:bg-green-100">
                                                                <CheckCircle className="mr-2 h-4 w-4" /> Approve PO
                                                             </DropdownMenuItem>
                                                        )}
                                                        {po.status === 'Approved' && (
                                                             <DropdownMenuItem onClick={() => handleMarkAsOrdered(po.id)}>
                                                                <ShoppingCart className="mr-2 h-4 w-4" /> Mark as Ordered
                                                             </DropdownMenuItem>
                                                        )}
                                                        {po.status === 'Ordered' && (
                                                             <DropdownMenuItem onClick={() => handleMarkAsReceived(po.id)}>
                                                                 <CheckCircle className="mr-2 h-4 w-4" /> Mark as Received
                                                             </DropdownMenuItem>
                                                        )}
                                                        {(po.status === 'Draft' || po.status === 'Pending Approval' || po.status === 'Approved') && (
                                                          <DropdownMenuItem onClick={() => handleCancelPO(po.id)} className="text-destructive focus:text-destructive focus:bg-destructive/10">
                                                              <XCircle className="mr-2 h-4 w-4" /> Cancel PO
                                                          </DropdownMenuItem>
                                                        )}
                                                        {(po.status === 'Draft') && (
                                                            <DropdownMenuItem
                                                              onSelect={() => handleDeleteDraftConfirmation(po.id)}
                                                              className="text-destructive focus:text-destructive focus:bg-destructive/10"
                                                            >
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

                    {isClient ? (
                        totalPages > 1 && (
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
                        )
                    ) : (
                         <div className="pt-4 flex flex-col sm:flex-row items-center justify-between space-y-2 sm:space-y-0 min-h-[52px]">
                           <Skeleton className="h-5 w-20 rounded-md" />
                           <div className="flex space-x-2">
                               <Skeleton className="h-9 w-[90px] rounded-md" />
                               <Skeleton className="h-9 w-[70px] rounded-md" />
                           </div>
                       </div>
                    )}
                </CardContent>
            </Card>
            {poAboutToBeDeleted && (
                 <AlertDialog open={isDeletePurchaseOrderAlertDialogOpen} onOpenChange={(isOpen) => {setIsDeletePurchaseOrderAlertDialogOpen(isOpen); if (!isOpen) setPurchaseOrderToDeleteId(null);}}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete PO draft "{poAboutToBeDeleted.poNumber}".
                        </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => {setIsDeletePurchaseOrderAlertDialogOpen(false); setPurchaseOrderToDeleteId(null);}}>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={executeDeleteDraft} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                            Delete
                        </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
        </>
    );
}
