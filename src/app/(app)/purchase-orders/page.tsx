
'use client';

import * as React from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { MoreHorizontal, PlusCircle, FileEdit, Trash2, Eye, CheckCircle, XCircle, ShoppingCart, FileDown, ChevronLeft, ChevronRight, Printer } from "lucide-react";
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
import { usePurchaseOrderStore, useInventoryStore, useUIDialogStore } from '@/lib/store';
import type { PurchaseOrder, PurchaseOrderItem, PurchaseOrderStatus } from "@/lib/types";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  // DialogFooter, // Not used directly from here anymore, used in dialog content itself
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import { ClientOnlyDate } from '@/components/client-only-date';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from "@/components/ui/checkbox";
import { logAuditEvent } from '@/lib/audit-logger';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

const ITEMS_PER_PAGE = 10;

export default function PurchaseOrdersPage() {
    const { toast } = useToast();
    const { purchaseOrders, updatePurchaseOrderStatus, deletePurchaseOrder, getPurchaseOrderById, deleteMultiplePurchaseOrders } = usePurchaseOrderStore();
    const { updateItem: updateInventoryItem, getItemById: getInventoryItemById, addItem: addInventoryItem } = useInventoryStore(); 
    const { 
      isAddItemDialogOpen: isViewPODialogOpen, // Using generic dialog state for viewing PO
      openAddItemDialog: openViewPODialog,     // Map to openAddItemDialog
      closeAddItemDialog: closeViewPODialog,   // Map to closeAddItemDialog
      editingItemId: viewingPOId,              // Use editingItemId to store PO ID for viewing
      openEditItemDialog: setViewingPOId,        // Map to openEditItemDialog to set PO ID
    } = useUIDialogStore();
    
    const [currentPage, setCurrentPage] = React.useState(1);
    const [searchTerm, setSearchTerm] = React.useState('');
    const [statusFilter, setStatusFilter] = React.useState<PurchaseOrderStatus | 'all'>('all');
    const [isClient, setIsClient] = React.useState(false);

    const [isDeletePurchaseOrderAlertDialogOpen, setIsDeletePurchaseOrderAlertDialogOpen] = React.useState(false);
    const [purchaseOrderToDeleteId, setPurchaseOrderToDeleteId] = React.useState<string | null>(null);

    const [selectedPOIds, setSelectedPOIds] = React.useState<string[]>([]);
    const [isBatchDeletePODialogOpen, setIsBatchDeletePODialogOpen] = React.useState(false);

    const poToView = viewingPOId ? getPurchaseOrderById(viewingPOId) : null;


    React.useEffect(() => {
      setIsClient(true);
      logAuditEvent('VIEW_PO_LIST', 'User viewed purchase order list page.');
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
        setSelectedPOIds([]);
    };

    const handleNextPage = () => {
        setCurrentPage((prev) => Math.min(prev + 1, totalPages));
        setSelectedPOIds([]);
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
        logAuditEvent('APPROVE_PO', `Approved PO ${purchaseOrders.find(p=>p.id === poId)?.poNumber}`, 'success', undefined, poId);
        toast({title: "PO Approved", description: `Purchase Order ${purchaseOrders.find(p=>p.id === poId)?.poNumber} is now Approved.`});
    };

    const handleMarkAsOrdered = (poId: string) => {
        updatePurchaseOrderStatus(poId, 'Ordered');
        logAuditEvent('ORDER_PO', `Marked PO ${purchaseOrders.find(p=>p.id === poId)?.poNumber} as Ordered`, 'success', undefined, poId);
         toast({title: "PO Ordered", description: `Purchase Order ${purchaseOrders.find(p=>p.id === poId)?.poNumber} marked as Ordered.`});
    };
    
    const handleMarkAsReceived = (poId: string) => {
        const po = purchaseOrders.find(p => p.id === poId);
        if (po) {
            po.items.forEach(orderItem => {
                let stockItem = getInventoryItemById(orderItem.itemId || ''); 
                if (!stockItem) { 
                    stockItem = purchaseOrders.flatMap(p => p.items)
                                              .filter(i => i.itemName === orderItem.itemName && i.itemId)
                                              .map(i => getInventoryItemById(i.itemId!))
                                              .find(Boolean); 
                }

                if (stockItem) {
                    updateInventoryItem({ // Pass partial updates
                        ...stockItem, // Pass existing item to ensure all fields are present
                        quantity: stockItem.quantity + orderItem.quantity,
                    });
                } else {
                    const newItemForInventory = {
                        name: orderItem.itemName,
                        description: orderItem.description || "",
                        category: "Default", 
                        quantity: orderItem.quantity,
                        unit: orderItem.unit || "Units", 
                        reorderPoint: 10, 
                        location: "", 
                        supplier: po.supplier || "",
                    };
                    const added = addInventoryItem(newItemForInventory);
                    logAuditEvent('RECEIVE_PO_ITEM_ADDED', `Item "${orderItem.itemName}" (ID: ${added.id}) added to inventory from PO ${po.poNumber}`, 'success', undefined, po.id);
                }
            });
            updatePurchaseOrderStatus(poId, 'Received');
            logAuditEvent('RECEIVE_PO', `Received items for PO ${po.poNumber}`, 'success', undefined, po.id);
            toast({title: "PO Received", description: `Items for PO ${po.poNumber} received and stock updated/added.`});
        }
    };

    const handleCancelPO = (poId: string) => {
        updatePurchaseOrderStatus(poId, 'Cancelled');
        logAuditEvent('CANCEL_PO', `Cancelled PO ${purchaseOrders.find(p=>p.id === poId)?.poNumber}`, 'success', undefined, poId);
         toast({title: "PO Cancelled", description: `Purchase Order ${purchaseOrders.find(p=>p.id === poId)?.poNumber} has been Cancelled.`, variant: "destructive"});
    };

    const handleDeleteDraftConfirmation = (poId: string) => {
        setPurchaseOrderToDeleteId(poId);
        setIsDeletePurchaseOrderAlertDialogOpen(true);
    };

    const executeDeleteDraft = () => {
        if (poAboutToBeDeleted) {
            deletePurchaseOrder(poAboutToBeDeleted.id);
            logAuditEvent('DELETE_PO', `Deleted PO draft ${poAboutToBeDeleted.poNumber}`, 'success', undefined, poAboutToBeDeleted.id, poAboutToBeDeleted);
            toast({title: "Draft Deleted", description: `PO Draft ${poAboutToBeDeleted.poNumber} has been deleted.`});
            setIsDeletePurchaseOrderAlertDialogOpen(false);
            setPurchaseOrderToDeleteId(null);
        }
    };

    const executeBatchDeletePO = () => {
        const deletablePOs = selectedPOIds.filter(id => {
            const po = getPurchaseOrderById(id);
            return po && (po.status === 'Draft' || po.status === 'Cancelled');
        });

        if (deletablePOs.length > 0) {
            deleteMultiplePurchaseOrders(deletablePOs);
            logAuditEvent('BATCH_DELETE_POS', `Deleted ${deletablePOs.length} POs. IDs: ${deletablePOs.join(', ')}`, 'success');
            toast({
            title: `${deletablePOs.length} Purchase Order(s) Deleted`,
            description: "Selected draft or cancelled POs have been removed.",
            });
        } else {
            logAuditEvent('BATCH_DELETE_POS_NO_ACTION', `No deletable POs selected. Attempted IDs: ${selectedPOIds.join(', ')}`, 'info');
            toast({
            title: "No POs Deleted",
            description: "Only Draft or Cancelled POs can be batch deleted.",
            variant: "destructive"
            });
        }
        setIsBatchDeletePODialogOpen(false);
        setSelectedPOIds([]);
    };

    const handleSelectAllPOs = (checked: boolean) => {
        if (checked) {
            setSelectedPOIds(currentPOs.map(po => po.id));
        } else {
            setSelectedPOIds([]);
        }
    };

    const handleSelectPO = (poId: string, checked: boolean) => {
        if (checked) {
            setSelectedPOIds([...selectedPOIds, poId]);
        } else {
            setSelectedPOIds(selectedPOIds.filter(id => id !== poId));
        }
    };
    
    const handleOpenViewPODialogInternal = (poId: string) => {
        setViewingPOId(poId); // This now sets the editingItemId in UIDialogStore
        openViewPODialog();    // This sets isAddItemDialogOpen to true
    };

    const handleCloseViewPODialogInternal = () => {
      closeViewPODialog(); // This sets isAddItemDialogOpen to false and editingItemId to null
    };


    const isSelectAllPOsIndeterminate = selectedPOIds.length > 0 && selectedPOIds.length < currentPOs.length;
    const isSelectAllPOsChecked = selectedPOIds.length === currentPOs.length && currentPOs.length > 0;

    let selectAllPOsCheckedState: boolean | 'indeterminate' = false;
    if (isClient && currentPOs.length > 0) { 
      if (isSelectAllPOsIndeterminate) {
          selectAllPOsCheckedState = 'indeterminate';
      } else if (isSelectAllPOsChecked) {
          selectAllPOsCheckedState = true;
      }
    }


    return (
        <div className="flex flex-col gap-6 md:gap-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <h1 className="text-2xl sm:text-3xl font-bold">Purchase Orders</h1>
                <div className="flex gap-2 w-full sm:w-auto">
                    {selectedPOIds.length > 0 && (
                         <Button variant="destructive" onClick={() => setIsBatchDeletePODialogOpen(true)} className="w-full sm:w-auto">
                            <Trash2 className="mr-2 h-4 w-4" /> Delete ({selectedPOIds.length})
                        </Button>
                    )}
                    <Button asChild className="w-full sm:w-auto">
                        <Link href="/purchase-orders/new">
                            <PlusCircle className="mr-2 h-4 w-4" /> Create Purchase Order
                        </Link>
                    </Button>
                </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4">
                <Input
                    placeholder="Search by PO No, Supplier, Item..."
                    value={searchTerm}
                    onChange={handleSearchChange}
                    className="w-full sm:max-w-xs md:max-w-sm"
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
                                    <TableHead padding="checkbox" className="w-[40px] sm:w-auto">
                                        <Checkbox
                                            checked={selectAllPOsCheckedState}
                                            onCheckedChange={(checked) => handleSelectAllPOs(Boolean(checked))}
                                            aria-label="Select all purchase orders on this page"
                                            disabled={!isClient || currentPOs.length === 0}
                                        />
                                    </TableHead>
                                    <TableHead>PO No</TableHead>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Supplier</TableHead>
                                    <TableHead className="hidden md:table-cell">Items</TableHead>
                                    <TableHead>Units</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right"><span className="sr-only">Actions</span></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {!isClient && currentPOs.length === 0 ? (
                                     Array(5).fill(null).map((_, index) => (
                                        <TableRow key={`skeleton-po-${index}`}>
                                            <TableCell><Skeleton className="h-5 w-5 rounded" /></TableCell>
                                            <TableCell><Skeleton className="h-5 w-20 rounded" /></TableCell>
                                            <TableCell><Skeleton className="h-5 w-24 rounded" /></TableCell>
                                            <TableCell><Skeleton className="h-5 w-32 rounded" /></TableCell>
                                            <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-28 rounded" /></TableCell>
                                            <TableCell><Skeleton className="h-5 w-16 rounded" /></TableCell>
                                            <TableCell><Skeleton className="h-6 w-24 rounded-full" /></TableCell>
                                            <TableCell className="text-right"><Skeleton className="h-8 w-8 rounded" /></TableCell>
                                        </TableRow>
                                    ))
                                ) : currentPOs.length > 0 ? (
                                    currentPOs.map((po) => (
                                        <TableRow key={po.id} data-state={selectedPOIds.includes(po.id) ? "selected" : ""}>
                                            <TableCell padding="checkbox">
                                                <Checkbox
                                                    checked={selectedPOIds.includes(po.id)}
                                                    onCheckedChange={(checked) => handleSelectPO(po.id, Boolean(checked))}
                                                    aria-label={`Select purchase order ${po.poNumber}`}
                                                />
                                            </TableCell>
                                            <TableCell className="font-medium">{po.poNumber}</TableCell>
                                            <TableCell><ClientOnlyDate date={po.dateGenerated} /></TableCell>
                                            <TableCell>{po.supplier ?? 'N/A'}</TableCell>
                                            <TableCell className="hidden md:table-cell">
                                                {po.items.map(item => `${item.itemName} (${item.quantity})`).join(', ').substring(0,50) + (po.items.map(item => `${item.itemName} (${item.quantity})`).join(', ').length > 50 ? '...' : '')}
                                            </TableCell>
                                             <TableCell>
                                                {po.items.map(item => item.unit || 'N/A').join(', ').substring(0,30) + (po.items.map(item => item.unit || 'N/A').join(', ').length > 30 ? '...' : '')}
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
                                                            <span className="sr-only">Toggle menu for PO {po.poNumber}</span>
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                        <DropdownMenuItem onClick={() => handleOpenViewPODialogInternal(po.id)}>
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
                                        <TableCell colSpan={8} className="h-24 text-center"> {/* Adjusted colSpan */}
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
             <AlertDialog open={isBatchDeletePODialogOpen} onOpenChange={setIsBatchDeletePODialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                    <AlertDialogTitle>Delete Selected Purchase Orders?</AlertDialogTitle>
                    <AlertDialogDescription>
                        Are you sure you want to delete {selectedPOIds.length} purchase order(s)? This action cannot be undone. Only Draft or Cancelled POs will be deleted.
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={executeBatchDeletePO} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                        Delete POs
                    </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

             {/* Purchase Order Preview Dialog */}
            <Dialog open={isViewPODialogOpen} onOpenChange={(isOpen) => { if (!isOpen) handleCloseViewPODialogInternal(); }}>
                <DialogContent className={cn("sm:max-w-3xl po-print-dialog")}> {/* Added po-print-dialog class */}
                  <div className="print-content"> {/* Wrapper for printable content */}
                    <DialogHeader>
                        <DialogTitle>Purchase Order Details: {poToView?.poNumber}</DialogTitle>
                        <DialogDescription>
                            Preview of Purchase Order {poToView?.poNumber}. Generated on <ClientOnlyDate date={poToView?.dateGenerated || new Date()} />.
                        </DialogDescription>
                    </DialogHeader>
                    {poToView ? (
                        <div className="grid gap-6 py-4 max-h-[70vh] overflow-y-auto pr-4">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-lg">Supplier Information</CardTitle>
                                </CardHeader>
                                <CardContent className="text-sm space-y-1">
                                    <p><span className="font-semibold">Supplier:</span> {poToView.supplier || 'N/A'}</p>
                                    {/* Add more supplier details here if available in future */}
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-lg">Order Items</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    {poToView.items.length > 0 ? (
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead>Item Name</TableHead>
                                                    <TableHead className="hidden sm:table-cell">Description</TableHead>
                                                    <TableHead className="text-right">Quantity</TableHead>
                                                    <TableHead className="text-right">Unit</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {poToView.items.map((item, index) => (
                                                    <TableRow key={`${item.itemName}-${index}`}>
                                                        <TableCell className="font-medium">{item.itemName}</TableCell>
                                                        <TableCell className="hidden sm:table-cell text-muted-foreground">{item.description || '-'}</TableCell>
                                                        <TableCell className="text-right">{item.quantity}</TableCell>
                                                        <TableCell className="text-right">{item.unit || 'N/A'}</TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    ) : (
                                        <p className="text-muted-foreground text-center">No items in this purchase order.</p>
                                    )}
                                </CardContent>
                            </Card>
                            
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-lg">Order Summary & Notes</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-2 text-sm">
                                     <div className="flex justify-between">
                                        <span className="font-semibold">Status:</span>
                                        <Badge variant={getStatusBadgeVariant(poToView.status)}>{poToView.status}</Badge>
                                    </div>
                                     <div className="flex justify-between">
                                        <span className="font-semibold">Generated By:</span>
                                        <span>{poToView.createdBy}</span> {/* TODO: Fetch actual staff name if needed */}
                                    </div>
                                    <Separator className="my-2"/>
                                    <p><span className="font-semibold">Notes:</span> {poToView.notes || 'No notes provided.'}</p>
                                </CardContent>
                            </Card>
                        </div>
                    ) : (
                        <div className="py-10 text-center">
                            <p className="text-muted-foreground">Loading purchase order details...</p>
                        </div>
                    )}
                    <div className="pt-4 flex justify-end space-x-2 dialog-footer-print-hidden"> {/* Added dialog-footer-print-hidden class */}
                        <Button variant="outline" onClick={() => window.print()} className="w-full sm:w-auto">
                            <Printer className="mr-2 h-4 w-4" /> Print PO
                        </Button>
                        <DialogClose asChild>
                            <Button type="button" className="w-full sm:w-auto" onClick={handleCloseViewPODialogInternal}>Close</Button>
                        </DialogClose>
                    </div>
                  </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
