
'use client';

import * as React from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MoreHorizontal, PlusCircle, FileEdit, Trash2, Eye, CheckCircle, XCircle, ChevronLeft, ChevronRight, Truck } from "lucide-react";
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
import { useRequisitionStore } from '@/lib/store';
import type { Requisition, RequisitionStatus } from "@/lib/types";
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
import { Checkbox } from "@/components/ui/checkbox";
import { logAuditEvent } from '@/lib/audit-logger';


const ITEMS_PER_PAGE = 10;

export default function RequisitionsPage() {
    const { toast } = useToast();
    const { requisitions, updateRequisitionStatus, deleteRequisition, getRequisitionById, deleteMultipleRequisitions } = useRequisitionStore();
    
    const [currentPage, setCurrentPage] = React.useState(1);
    const [searchTerm, setSearchTerm] = React.useState('');
    const [statusFilter, setStatusFilter] = React.useState<RequisitionStatus | 'all'>('all');
    const [isClient, setIsClient] = React.useState(false);

    const [isDeleteRequisitionAlertDialogOpen, setIsDeleteRequisitionAlertDialogOpen] = React.useState(false);
    const [requisitionToDeleteId, setRequisitionToDeleteId] = React.useState<string | null>(null);

    // State for batch delete
    const [selectedRequisitionIds, setSelectedRequisitionIds] = React.useState<string[]>([]);
    const [isBatchDeleteRequisitionDialogOpen, setIsBatchDeleteRequisitionDialogOpen] = React.useState(false);


    React.useEffect(() => {
      setIsClient(true);
      logAuditEvent('VIEW_REQUISITION_LIST', 'User viewed requisition list page.');
    }, []);
    
    const requisitionAboutToBeDeleted = requisitionToDeleteId ? getRequisitionById(requisitionToDeleteId) : null;

    const filteredRequisitions = React.useMemo(() => {
        return requisitions.filter(req => {
            const matchesSearch = searchTerm === '' ||
                req.requisitionNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                req.requestedBy.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                req.items.some(item => item.itemName.toLowerCase().includes(searchTerm.toLowerCase()));

            const matchesStatus = statusFilter === 'all' || req.status === statusFilter;

            return matchesSearch && matchesStatus;
        }).sort((a,b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime());
    }, [requisitions, searchTerm, statusFilter]);

    const totalPages = Math.ceil(filteredRequisitions.length / ITEMS_PER_PAGE);
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    const currentRequisitions = filteredRequisitions.slice(startIndex, endIndex);

    const handlePreviousPage = () => {
        setCurrentPage((prev) => Math.max(prev - 1, 1));
        setSelectedRequisitionIds([]); 
    };

    const handleNextPage = () => {
        setCurrentPage((prev) => Math.min(prev + 1, totalPages));
        setSelectedRequisitionIds([]); 
    };

    const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(event.target.value);
        setCurrentPage(1);
    };

     const handleStatusChange = (value: string) => {
        setStatusFilter(value as RequisitionStatus | 'all');
        setCurrentPage(1);
    };

    const getStatusBadgeVariant = (status: RequisitionStatus) => {
        switch (status) {
            case 'Pending': return 'secondary';
            case 'Approved': return 'outline';
            case 'Issued': return 'default';
            case 'Partially Issued': return 'outline';
            case 'Rejected': return 'destructive';
            default: return 'secondary';
        }
    };

    const handleApprove = (reqId: string) => {
        updateRequisitionStatus(reqId, 'Approved', 'staff-admin-mock'); // TODO: Replace mock admin
        logAuditEvent('APPROVE_REQUISITION', `Approved requisition ${requisitions.find(r=>r.id === reqId)?.requisitionNumber}`, 'success', undefined, reqId);
        toast({ title: "Requisition Approved", description: `Requisition ${requisitions.find(r=>r.id === reqId)?.requisitionNumber} approved.`});
    };
    const handleReject = (reqId: string) => {
        updateRequisitionStatus(reqId, 'Rejected');
        logAuditEvent('REJECT_REQUISITION', `Rejected requisition ${requisitions.find(r=>r.id === reqId)?.requisitionNumber}`, 'success', undefined, reqId);
        toast({ title: "Requisition Rejected", description: `Requisition ${requisitions.find(r=>r.id === reqId)?.requisitionNumber} rejected.`, variant: "destructive"});
    };
    
    const handleDeleteConfirmation = (currentRequisitionId: string) => {
        setRequisitionToDeleteId(currentRequisitionId);
        setIsDeleteRequisitionAlertDialogOpen(true);
    };

    const executeDeleteRequisition = () => {
        if (requisitionAboutToBeDeleted) {
            deleteRequisition(requisitionAboutToBeDeleted.id);
             logAuditEvent('DELETE_REQUISITION', `Deleted requisition ${requisitionAboutToBeDeleted.requisitionNumber}`, 'success', undefined, requisitionAboutToBeDeleted.id, requisitionAboutToBeDeleted);
            toast({ title: "Requisition Deleted", description: `Requisition ${requisitionAboutToBeDeleted.requisitionNumber} has been deleted.` });
            setIsDeleteRequisitionAlertDialogOpen(false);
            setRequisitionToDeleteId(null);
        }
    };

    const executeBatchDeleteRequisition = () => {
        deleteMultipleRequisitions(selectedRequisitionIds);
        logAuditEvent('BATCH_DELETE_REQUISITIONS', `Deleted ${selectedRequisitionIds.length} requisitions.`, 'success', undefined, selectedRequisitionIds.join(', '));
        toast({
        title: `${selectedRequisitionIds.length} Requisition(s) Deleted`,
        description: "Selected requisitions have been removed.",
        });
        setIsBatchDeleteRequisitionDialogOpen(false);
        setSelectedRequisitionIds([]);
    };

    const handleSelectAllRequisitions = (checked: boolean) => {
        if (checked) {
        setSelectedRequisitionIds(currentRequisitions.map(req => req.id));
        } else {
        setSelectedRequisitionIds([]);
        }
    };

    const handleSelectRequisition = (requisitionId: string, checked: boolean) => {
        if (checked) {
        setSelectedRequisitionIds([...selectedRequisitionIds, requisitionId]);
        } else {
        setSelectedRequisitionIds(selectedRequisitionIds.filter(id => id !== requisitionId));
        }
    };
    
    const isSelectAllRequisitionsIndeterminate = selectedRequisitionIds.length > 0 && selectedRequisitionIds.length < currentRequisitions.length;
    const isSelectAllRequisitionsChecked = selectedRequisitionIds.length === currentRequisitions.length && currentRequisitions.length > 0;

    let selectAllRequisitionsCheckedState: boolean | 'indeterminate' = false;
    if (isSelectAllRequisitionsIndeterminate) {
        selectAllRequisitionsCheckedState = 'indeterminate';
    } else if (isSelectAllRequisitionsChecked) {
        selectAllRequisitionsCheckedState = true;
    }


    return (
        <div className="flex flex-col gap-6 md:gap-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <h1 className="text-2xl sm:text-3xl font-bold">Requisitions</h1>
                <div className="flex gap-2 w-full sm:w-auto">
                    {selectedRequisitionIds.length > 0 && (
                        <Button variant="destructive" onClick={() => setIsBatchDeleteRequisitionDialogOpen(true)} className="w-full sm:w-auto">
                            <Trash2 className="mr-2 h-4 w-4" /> Delete ({selectedRequisitionIds.length})
                        </Button>
                    )}
                    <Button asChild className="w-full sm:w-auto">
                        <Link href="/requisitions/new">
                            <PlusCircle className="mr-2 h-4 w-4" /> New Requisition
                        </Link>
                    </Button>
                </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4">
                <Input
                    placeholder="Search by Req No, Requester, Item..."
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
                        <SelectItem value="Pending">Pending</SelectItem>
                        <SelectItem value="Approved">Approved</SelectItem>
                        <SelectItem value="Issued">Issued</SelectItem>
                        <SelectItem value="Partially Issued">Partially Issued</SelectItem>
                        <SelectItem value="Rejected">Rejected</SelectItem>
                    </SelectContent>
                </Select>
            </div>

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
                                    <TableHead padding="checkbox" className="w-[40px] sm:w-auto">
                                    <Checkbox
                                        checked={selectAllRequisitionsCheckedState}
                                        onCheckedChange={(checked) => handleSelectAllRequisitions(Boolean(checked))}
                                        aria-label="Select all requisitions on this page"
                                    />
                                    </TableHead>
                                    <TableHead>Req No</TableHead>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Requested By</TableHead>
                                    <TableHead className="hidden md:table-cell">Items</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right"><span className="sr-only">Actions</span></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {!isClient && currentRequisitions.length === 0 ? (
                                    Array(5).fill(null).map((_, index) => (
                                        <TableRow key={`skeleton-req-${index}`}>
                                            <TableCell><Skeleton className="h-5 w-5 rounded" /></TableCell>
                                            <TableCell><Skeleton className="h-5 w-20 rounded" /></TableCell>
                                            <TableCell><Skeleton className="h-5 w-24 rounded" /></TableCell>
                                            <TableCell><Skeleton className="h-5 w-32 rounded" /></TableCell>
                                            <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-28 rounded" /></TableCell>
                                            <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                                            <TableCell className="text-right"><Skeleton className="h-8 w-8 rounded" /></TableCell>
                                        </TableRow>
                                    ))
                                ) : currentRequisitions.length > 0 ? (
                                    currentRequisitions.map((req) => (
                                        <TableRow key={req.id} data-state={selectedRequisitionIds.includes(req.id) ? "selected" : ""}>
                                             <TableCell padding="checkbox">
                                                <Checkbox
                                                    checked={selectedRequisitionIds.includes(req.id)}
                                                    onCheckedChange={(checked) => handleSelectRequisition(req.id, Boolean(checked))}
                                                    aria-label={`Select requisition ${req.requisitionNumber}`}
                                                />
                                            </TableCell>
                                            <TableCell className="font-medium">{req.requisitionNumber}</TableCell>
                                            <TableCell><ClientOnlyDate date={req.dateRequested} /></TableCell>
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
                                                        <DropdownMenuItem>
                                                            <Eye className="mr-2 h-4 w-4" /> View Details
                                                        </DropdownMenuItem>
                                                        {(req.status === 'Pending' || req.status === 'Rejected') && (
                                                          <DropdownMenuItem asChild>
                                                              <Link href={`/requisitions/edit/${req.id}`}>
                                                                  <FileEdit className="mr-2 h-4 w-4" /> Edit
                                                              </Link>
                                                          </DropdownMenuItem>
                                                        )}
                                                        {req.status === 'Pending' && (
                                                            <>
                                                                 <DropdownMenuSeparator />
                                                                 <DropdownMenuItem onClick={() => handleApprove(req.id)} className="text-green-600 focus:text-green-700 focus:bg-green-100">
                                                                    <CheckCircle className="mr-2 h-4 w-4" /> Approve
                                                                 </DropdownMenuItem>
                                                                 <DropdownMenuItem onClick={() => handleReject(req.id)} className="text-destructive focus:text-destructive focus:bg-destructive/10">
                                                                     <XCircle className="mr-2 h-4 w-4" /> Reject
                                                                 </DropdownMenuItem>
                                                            </>
                                                        )}
                                                         {(req.status === 'Approved' || req.status === 'Partially Issued') && (
                                                            <>
                                                               <DropdownMenuSeparator />
                                                                <DropdownMenuItem asChild>
                                                                    <Link href={`/issuance/new?requisitionId=${req.id}`}>
                                                                        <Truck className="mr-2 h-4 w-4" /> Issue Items
                                                                    </Link>
                                                                </DropdownMenuItem>
                                                            </>
                                                        )}
                                                        {(req.status === 'Pending' || req.status === 'Rejected') && (
                                                          <>
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem
                                                              onSelect={() => handleDeleteConfirmation(req.id)}
                                                              className="text-destructive focus:text-destructive focus:bg-destructive/10"
                                                            >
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
                                        <TableCell colSpan={7} className="h-24 text-center">
                                            No requisitions found matching your criteria.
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

            {requisitionAboutToBeDeleted && (
                <AlertDialog open={isDeleteRequisitionAlertDialogOpen} onOpenChange={(isOpen) => {setIsDeleteRequisitionAlertDialogOpen(isOpen); if (!isOpen) setRequisitionToDeleteId(null);}}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete requisition "{requisitionAboutToBeDeleted.requisitionNumber}".
                        </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => {setIsDeleteRequisitionAlertDialogOpen(false); setRequisitionToDeleteId(null);}}>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={executeDeleteRequisition} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                            Delete
                        </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}

            <AlertDialog open={isBatchDeleteRequisitionDialogOpen} onOpenChange={setIsBatchDeleteRequisitionDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                    <AlertDialogTitle>Delete Selected Requisitions?</AlertDialogTitle>
                    <AlertDialogDescription>
                        Are you sure you want to delete {selectedRequisitionIds.length} requisition(s)? This action cannot be undone.
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={executeBatchDeleteRequisition} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                        Delete Requisitions
                    </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

        </div>
    );
}
