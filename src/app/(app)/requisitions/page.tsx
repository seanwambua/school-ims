
'use client';

import * as React from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MoreHorizontal, PlusCircle, FileEdit, Trash2, Eye, CheckCircle, XCircle, ChevronLeft, ChevronRight, Truck, Save } from "lucide-react";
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
import { useRequisitionStore, useInventoryStore, useSettingsStore, useUIDialogStore } from '@/lib/store';
import type { Requisition, RequisitionStatus, RequisitionItem, Item as InventoryItem, StaffMember, Grade } from "@/lib/types";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import { Form } from "@/components/ui/form";
import { ClientOnlyDate } from '@/components/client-only-date';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from "@/components/ui/checkbox";
import { logAuditEvent } from '@/lib/audit-logger';
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { requisitionFormSchema, type RequisitionFormValues } from '@/lib/schemas';
import { RequisitionForm } from '@/components/requisition-form';
import Link from 'next/link';
import { useRouter as useNextRouter } from 'next/navigation';


const ITEMS_PER_PAGE = 10;
const defaultRequisitionFormValues: RequisitionFormValues = {
  requesterType: "",
  requesterId: "",
  reason: "",
  items: [{ itemId: "", itemName: "", quantityRequested: 1, itemDescription: "", itemUnit: "" }],
};

export default function RequisitionsPage() {
    const { toast } = useToast();
    const router = useNextRouter(); 
    const { requisitions, updateRequisitionStatus, deleteRequisition, getRequisitionById, deleteMultipleRequisitions, addRequisition, updateRequisition } = useRequisitionStore();
    const { items: inventoryItems, getItemById: getInventoryItemById } = useInventoryStore();
    const { staffMembers, grades } = useSettingsStore();
    const { 
        isAddRequisitionDialogOpen, openAddRequisitionDialog, closeAddRequisitionDialog,
        isEditRequisitionDialogOpen, editingRequisitionId, openEditRequisitionDialog, closeEditRequisitionDialog,
        openAddFulfillmentDialog 
    } = useUIDialogStore();
    
    const [currentPage, setCurrentPage] = React.useState(1);
    const [searchTerm, setSearchTerm] = React.useState('');
    const [statusFilter, setStatusFilter] = React.useState<RequisitionStatus | 'all'>('all');
    const [isClient, setIsClient] = React.useState(false);

    const [isDeleteRequisitionAlertDialogOpen, setIsDeleteRequisitionAlertDialogOpen] = React.useState(false);
    const [requisitionToDeleteId, setRequisitionToDeleteId] = React.useState<string | null>(null);

    const [selectedRequisitionIds, setSelectedRequisitionIds] = React.useState<string[]>([]);
    const [isBatchDeleteRequisitionDialogOpen, setIsBatchDeleteRequisitionDialogOpen] = React.useState(false);
    
    const [viewingRequisition, setViewingRequisition] = React.useState<Requisition | null>(null);
    const [isViewRequisitionDialogOpen, setIsViewRequisitionDialogOpen] = React.useState(false);


    const addRequisitionForm = useForm<RequisitionFormValues>({
        resolver: zodResolver(requisitionFormSchema),
        defaultValues: defaultRequisitionFormValues,
    });

    const editRequisitionForm = useForm<RequisitionFormValues>({
        resolver: zodResolver(requisitionFormSchema),
         defaultValues: defaultRequisitionFormValues,
    });


    React.useEffect(() => {
      setIsClient(true);
      logAuditEvent('VIEW_REQUISITION_LIST', 'User viewed requisition list page.');
    }, []);
    
   React.useEffect(() => {
        if (editingRequisitionId && isEditRequisitionDialogOpen) {
            const requisitionData = getRequisitionById(editingRequisitionId);
            if (requisitionData) {
                editRequisitionForm.reset({
                    requesterType: requisitionData.requestedBy.type,
                    requesterId: requisitionData.requestedBy.id,
                    reason: requisitionData.reason || "",
                    items: requisitionData.items.map(item => ({
                        itemId: item.itemId, 
                        itemName: item.itemName,
                        itemDescription: item.itemDescription || "",
                        itemUnit: item.itemUnit || "",
                        quantityRequested: item.quantityRequested,
                    })),
                });
            }
        } else if (!isEditRequisitionDialogOpen) {
             editRequisitionForm.reset(defaultRequisitionFormValues);
        }
    }, [editingRequisitionId, isEditRequisitionDialogOpen, getRequisitionById, editRequisitionForm]);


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

    const handleOpenAddRequisitionDialog = () => {
        addRequisitionForm.reset(defaultRequisitionFormValues);
        openAddRequisitionDialog();
    };

    const handleAddRequisitionSubmit = (values: RequisitionFormValues) => {
        const requestedBy = values.requesterType === 'Staff'
            ? staffMembers.find(s => s.id === values.requesterId)
            : grades.find(g => g.id === values.requesterId);

        if (!requestedBy) {
            logAuditEvent('CREATE_REQUISITION_FAILURE', `Invalid requester: Type - ${values.requesterType}, ID - ${values.requesterId}`, 'failure', undefined, undefined, undefined, values);
            toast({ title: "Error", description: "Invalid requester selected.", variant: "destructive" });
            return;
        }
        
        const requisitionItems: RequisitionItem[] = values.items.map(item => {
            const invItem = item.itemId ? getInventoryItemById(item.itemId) : null;
            return {
                itemId: item.itemId, 
                itemName: invItem ? invItem.name : item.itemName, 
                itemDescription: item.itemDescription || (invItem ? invItem.description : undefined),
                itemUnit: item.itemUnit || (invItem ? invItem.unit : undefined),
                quantityRequested: item.quantityRequested,
            };
        });

        try {
            const newReq = addRequisition({
                requestedBy: { id: requestedBy.id, name: requestedBy.name, type: values.requesterType as 'Staff' | 'Grade' },
                items: requisitionItems,
                reason: values.reason,
            });
            logAuditEvent('CREATE_REQUISITION', `Created requisition ${newReq.requisitionNumber}`, 'success', undefined, newReq.id, undefined, values);
            toast({ title: "Requisition Submitted", description: "Your request has been successfully submitted for approval." });
            closeAddRequisitionDialog();
        } catch (error: any) {
            logAuditEvent('CREATE_REQUISITION_FAILURE', `Failed to submit requisition: ${error.message}`, 'failure', undefined, undefined, undefined, values);
            toast({ title: "Error", description: "Failed to submit requisition. Please try again.", variant: "destructive" });
        }
    };
    
    const handleOpenEditRequisitionDialog = (requisitionId: string) => {
        const reqToEdit = getRequisitionById(requisitionId);
        if (reqToEdit) {
            if (reqToEdit.status !== 'Pending' && reqToEdit.status !== 'Rejected') {
                 logAuditEvent('EDIT_REQUISITION_NOT_ALLOWED', `Attempted to edit requisition ${reqToEdit.requisitionNumber} with status ${reqToEdit.status}`, 'failure', undefined, requisitionId);
                 toast({
                    title: "Cannot Edit",
                    description: `Requisition ${reqToEdit.requisitionNumber} is ${reqToEdit.status} and cannot be edited.`,
                    variant: "destructive",
                });
                return;
            }
            openEditRequisitionDialog(requisitionId); 
        } else {
            toast({ title: "Error", description: "Requisition not found for editing.", variant: "destructive" });
            logAuditEvent('UPDATE_REQUISITION_FAILURE', `Requisition not found for edit: ID ${requisitionId}`, 'failure');
        }
    };

    const handleEditRequisitionSubmit = (values: RequisitionFormValues) => {
        if (!editingRequisitionId) {
            toast({ title: "Error", description: "Cannot update requisition, original ID not found.", variant: "destructive" });
            logAuditEvent('UPDATE_REQUISITION_FAILURE', 'editingRequisitionId not found during submit.', 'failure', undefined, undefined, undefined, values);
            return;
        }
        const requisitionToUpdate = getRequisitionById(editingRequisitionId);
        if (!requisitionToUpdate) {
             toast({ title: "Error", description: "Cannot update requisition, original data not found.", variant: "destructive" });
             logAuditEvent('UPDATE_REQUISITION_FAILURE', `Original requisition data not found for ID: ${editingRequisitionId}`, 'failure', undefined, editingRequisitionId, undefined, values);
            return;
        }

        const oldValues = { ...requisitionToUpdate };
        const requestedBy = values.requesterType === 'Staff'
            ? staffMembers.find(s => s.id === values.requesterId)
            : grades.find(g => g.id === values.requesterId);

        if (!requestedBy) {
            toast({ title: "Error", description: "Invalid requester selected.", variant: "destructive" });
            logAuditEvent('UPDATE_REQUISITION_FAILURE', `Invalid requester for update: Type - ${values.requesterType}, ID - ${values.requesterId}`, 'failure', undefined, editingRequisitionId, oldValues, values);
            return;
        }
        
        const requisitionItems: RequisitionItem[] = values.items.map(item => {
            const invItem = item.itemId ? getInventoryItemById(item.itemId) : null;
            return {
                itemId: item.itemId,
                itemName: invItem ? invItem.name : item.itemName,
                itemDescription: item.itemDescription || (invItem ? invItem.description : undefined),
                itemUnit: item.itemUnit || (invItem ? invItem.unit : undefined),
                quantityRequested: item.quantityRequested,
            };
        });

        try {
            updateRequisition({
                //...requisitionToUpdate, // This was causing issues by potentially overriding id and other critical fields incorrectly
                id: editingRequisitionId, // Ensure ID is explicitly passed
                requestedBy: { id: requestedBy.id, name: requestedBy.name, type: values.requesterType as 'Staff' | 'Grade' },
                items: requisitionItems,
                reason: values.reason,
                status: 'Pending', // Always reset to pending on edit
                // Let store handle dateRequested, dateApproved, approvedBy, dateIssued logic based on status or if they are part of updatedRequisitionData in store
            });
            logAuditEvent('UPDATE_REQUISITION', `Updated requisition ${requisitionToUpdate.requisitionNumber}`, 'success', undefined, editingRequisitionId, oldValues, values);
            toast({ title: "Requisition Updated", description: `Requisition ${requisitionToUpdate.requisitionNumber} has been updated and reset to Pending.` });
            closeEditRequisitionDialog();
        } catch (error: any) {
             logAuditEvent('UPDATE_REQUISITION_FAILURE', `Failed to update requisition ${requisitionToUpdate.requisitionNumber}: ${error.message}`, 'failure', undefined, editingRequisitionId, oldValues, values);
            toast({ title: "Error", description: "Failed to update requisition. Please try again.", variant: "destructive" });
        }
    };
    
    const handleDeleteConfirmation = (currentRequisitionId: string) => {
        setRequisitionToDeleteId(currentRequisitionId);
        setIsDeleteRequisitionAlertDialogOpen(true);
    };

    const executeDeleteRequisition = () => {
        if (requisitionAboutToBeDeleted) {
            const oldReqValue = { ...requisitionAboutToBeDeleted };
            deleteRequisition(requisitionAboutToBeDeleted.id);
            logAuditEvent('DELETE_REQUISITION', `Deleted requisition ${oldReqValue.requisitionNumber}`, 'success', undefined, oldReqValue.id, oldReqValue);
            toast({ title: "Requisition Deleted", description: `Requisition ${oldReqValue.requisitionNumber} has been deleted.` });
            setIsDeleteRequisitionAlertDialogOpen(false);
            setRequisitionToDeleteId(null);
        }
    };

    const executeBatchDeleteRequisition = () => {
        const requisitionsToDeleteDetails = selectedRequisitionIds.map(id => getRequisitionById(id)).filter(Boolean) as Requisition[];
        deleteMultipleRequisitions(selectedRequisitionIds);
        logAuditEvent('BATCH_DELETE_REQUISITIONS', `Deleted ${selectedRequisitionIds.length} requisitions. IDs: ${selectedRequisitionIds.join(', ')}`, 'success', undefined, undefined, requisitionsToDeleteDetails.map(r => ({id: r.id, requisitionNumber: r.requisitionNumber })));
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
    
    const handleOpenViewDialog = (reqId: string) => {
        const req = getRequisitionById(reqId);
        if (req) {
            setViewingRequisition(req);
            setIsViewRequisitionDialogOpen(true);
        }
    };

    const isSelectAllRequisitionsIndeterminate = selectedRequisitionIds.length > 0 && selectedRequisitionIds.length < currentRequisitions.length;
    const isSelectAllRequisitionsChecked = selectedRequisitionIds.length === currentRequisitions.length && currentRequisitions.length > 0;

    let selectAllRequisitionsCheckedState: boolean | 'indeterminate' = false;
    if (isClient && currentRequisitions.length > 0) { 
        if (isSelectAllRequisitionsIndeterminate) {
            selectAllRequisitionsCheckedState = 'indeterminate';
        } else if (isSelectAllRequisitionsChecked) {
            selectAllRequisitionsCheckedState = true;
        }
    }


    return (
        <div className="flex flex-col gap-6 md:gap-8 w-auto">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <h1 className="text-2xl sm:text-3xl font-bold">Requisitions</h1>
                <div className="flex gap-2 w-full sm:w-auto">
                    {selectedRequisitionIds.length > 0 && (
                        <Button variant="destructive" onClick={() => setIsBatchDeleteRequisitionDialogOpen(true)} className="w-full sm:w-auto">
                            <Trash2 className="mr-2 h-4 w-4" /> Delete ({selectedRequisitionIds.length})
                        </Button>
                    )}
                    <Button onClick={handleOpenAddRequisitionDialog} className="w-full sm:w-auto">
                        <PlusCircle className="mr-2 h-4 w-4" /> New Requisition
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
                    <CardDescription>Manage and track all item requests. Actionable requisitions (approve, reject, fulfill) are managed on the <Link href="/fulfillment" className="text-primary underline">Fulfillment page</Link>.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead padding="checkbox" className="sm:w-auto">
                                    <Checkbox
                                        checked={selectAllRequisitionsCheckedState}
                                        onCheckedChange={(checked) => handleSelectAllRequisitions(Boolean(checked))}
                                        aria-label="Select all requisitions on this page"
                                        disabled={!isClient || currentRequisitions.length === 0}
                                    />
                                    </TableHead>
                                    <TableHead className="w-[50px]">No.</TableHead>
                                    <TableHead>Req No</TableHead>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Requested By</TableHead>
                                    <TableHead className="hidden md:table-cell">Items</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right"><span className="sr-only">Actions</span></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {!isClient && requisitions.length === 0 && filteredRequisitions.length === 0 ? ( 
                                    Array(5).fill(null).map((_, index) => (
                                        <TableRow key={`skeleton-req-${index}`}>
                                            <TableCell><Skeleton className="h-5 w-5 rounded" /></TableCell>
                                            <TableCell><Skeleton className="h-5 w-10 rounded" /></TableCell>
                                            <TableCell><Skeleton className="h-5 w-20 rounded" /></TableCell>
                                            <TableCell><Skeleton className="h-5 w-24 rounded" /></TableCell>
                                            <TableCell><Skeleton className="h-5 w-32 rounded" /></TableCell>
                                            <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-28 rounded" /></TableCell>
                                            <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                                            <TableCell className="text-right"><Skeleton className="h-8 w-8 rounded" /></TableCell>
                                        </TableRow>
                                    ))
                                ) : isClient && currentRequisitions.length === 0 && filteredRequisitions.length > 0 ? ( 
                                     <TableRow>
                                        <TableCell colSpan={8} className="h-24 text-center">
                                            No requisitions found matching your criteria.
                                        </TableCell>
                                    </TableRow>
                                ) : isClient && currentRequisitions.length === 0 && filteredRequisitions.length === 0 ? ( 
                                    <TableRow>
                                        <TableCell colSpan={8} className="h-24 text-center">
                                            No requisitions defined. Create one to get started.
                                        </TableCell>
                                    </TableRow>
                                ) : ( 
                                    currentRequisitions.map((req, index) => (
                                        <TableRow key={req.id} data-state={selectedRequisitionIds.includes(req.id) ? "selected" : ""}>
                                             <TableCell padding="checkbox">
                                                <Checkbox
                                                    checked={selectedRequisitionIds.includes(req.id)}
                                                    onCheckedChange={(checked) => handleSelectRequisition(req.id, Boolean(checked))}
                                                    aria-label={`Select requisition ${req.requisitionNumber}`}
                                                />
                                            </TableCell>
                                            <TableCell>{startIndex + index + 1}</TableCell>
                                            <TableCell className="font-medium">{req.requisitionNumber}</TableCell>
                                            <TableCell><ClientOnlyDate date={req.dateRequested} /></TableCell>
                                            <TableCell>{req.requestedBy.name} ({req.requestedBy.type})</TableCell>
                                            <TableCell className="hidden md:table-cell">
                                                {req.items.map(item => `${item.itemName} (${item.quantityRequested}${item.itemUnit ? ` ${item.itemUnit}`: ''})`).join(', ').substring(0,50) + (req.items.map(item => `${item.itemName} (${item.quantityRequested})`).join(', ').length > 50 ? '...' : '')}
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
                                                        <DropdownMenuItem onClick={() => handleOpenViewDialog(req.id)}>
                                                            <Eye className="mr-2 h-4 w-4" /> View Details
                                                        </DropdownMenuItem>
                                                        {(req.status === 'Pending' || req.status === 'Rejected') && (
                                                          <DropdownMenuItem onClick={() => handleOpenEditRequisitionDialog(req.id)}>
                                                              <FileEdit className="mr-2 h-4 w-4" /> Edit
                                                          </DropdownMenuItem>
                                                        )}
                                                         {(req.status === 'Approved' || req.status === 'Partially Issued') && (
                                                            <>
                                                               <DropdownMenuSeparator />
                                                                <DropdownMenuItem onClick={() => { openAddFulfillmentDialog(req.id); router.push('/fulfillment'); }}>
                                                                  <Truck className="mr-2 h-4 w-4" /> Fulfill Items
                                                                </DropdownMenuItem>
                                                            </>
                                                        )}
                                                        {(req.status === 'Pending' || req.status === 'Rejected' || req.status === 'Issued' ) && ( 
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
                       totalPages > 1 && (<div className="pt-4 flex flex-col sm:flex-row items-center justify-between space-y-2 sm:space-y-0 min-h-[52px]">
                           <Skeleton className="h-5 w-20 rounded-md" />
                           <div className="flex space-x-2">
                               <Skeleton className="h-9 w-[90px] rounded-md" />
                               <Skeleton className="h-9 w-[70px] rounded-md" />
                           </div>
                       </div>)
                    )}
                </CardContent>
            </Card>

            <Dialog open={isAddRequisitionDialogOpen} onOpenChange={(isOpen) => isOpen ? openAddRequisitionDialog() : closeAddRequisitionDialog()}>
                <DialogContent className="sm:max-w-3xl">
                    <DialogHeader>
                        <DialogTitle>New Item Requisition</DialogTitle>
                        <DialogDescription>Request items from the school inventory or specify new items.</DialogDescription>
                    </DialogHeader>
                    <Form {...addRequisitionForm}>
                        <form onSubmit={addRequisitionForm.handleSubmit(handleAddRequisitionSubmit)}>
                            <RequisitionForm
                                form={addRequisitionForm}
                                inventoryItems={inventoryItems}
                                staffMembers={staffMembers}
                                grades={grades}
                                isEditing={false}
                            />
                            <DialogFooter className="pt-6">
                                <DialogClose asChild>
                                    <Button type="button" variant="outline">Cancel</Button>
                                </DialogClose>
                                <Button type="submit" disabled={addRequisitionForm.formState.isSubmitting}>
                                    {addRequisitionForm.formState.isSubmitting ? "Submitting..." : "Submit Requisition"}
                                </Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>

            <Dialog open={isEditRequisitionDialogOpen} onOpenChange={(isOpen) => { if (!isOpen) closeEditRequisitionDialog(); }}>
                <DialogContent className="sm:max-w-3xl">
                    <DialogHeader>
                        <DialogTitle>Edit Requisition {getRequisitionById(editingRequisitionId || "")?.requisitionNumber}</DialogTitle>
                        <DialogDescription>Update the requested items and details. This will reset the status to 'Pending'.</DialogDescription>
                    </DialogHeader>
                    {editingRequisitionId && getRequisitionById(editingRequisitionId) ? (
                        <Form {...editRequisitionForm}>
                            <form onSubmit={editRequisitionForm.handleSubmit(handleEditRequisitionSubmit)}>
                                <RequisitionForm
                                    form={editRequisitionForm}
                                    inventoryItems={inventoryItems}
                                    staffMembers={staffMembers}
                                    grades={grades}
                                    isEditing={true}
                                />
                                <DialogFooter className="pt-6">
                                    <DialogClose asChild>
                                        <Button type="button" variant="outline">Cancel</Button>
                                    </DialogClose>
                                    <Button type="submit" disabled={editRequisitionForm.formState.isSubmitting}>
                                        {editRequisitionForm.formState.isSubmitting ? "Saving..." : <><Save className="mr-2 h-4 w-4" /> Save Changes</>}
                                    </Button>
                                </DialogFooter>
                            </form>
                        </Form>
                    ) : (
                        <div className="py-10 text-center text-muted-foreground">Loading requisition details...</div>
                    )}
                </DialogContent>
            </Dialog>
            
            <Dialog open={isViewRequisitionDialogOpen} onOpenChange={setIsViewRequisitionDialogOpen}>
                <DialogContent className="sm:max-w-xl">
                    <DialogHeader>
                        <DialogTitle>Requisition Details: {viewingRequisition?.requisitionNumber}</DialogTitle>
                        <DialogDescription>
                            Details for requisition submitted on <ClientOnlyDate date={viewingRequisition?.dateRequested || new Date()} />.
                        </DialogDescription>
                    </DialogHeader>
                    {viewingRequisition ? (
                        <div className="grid gap-4 py-4 max-h-[60vh] overflow-y-auto pr-2">
                             <div className="space-y-1">
                                <p><span className="font-semibold">Requested By:</span> {viewingRequisition.requestedBy.name} ({viewingRequisition.requestedBy.type})</p>
                                <p><span className="font-semibold">Status:</span> <Badge variant={getStatusBadgeVariant(viewingRequisition.status)}>{viewingRequisition.status}</Badge></p>
                                {viewingRequisition.reason && <p><span className="font-semibold">Reason:</span> {viewingRequisition.reason}</p>}
                                {viewingRequisition.approvedBy && <p><span className="font-semibold">Approved By:</span> {staffMembers.find(s=>s.id === viewingRequisition.approvedBy)?.name || viewingRequisition.approvedBy}</p>}
                                {viewingRequisition.dateApproved && <p><span className="font-semibold">Date Approved:</span> <ClientOnlyDate date={viewingRequisition.dateApproved} /></p>}
                                {viewingRequisition.dateIssued && <p><span className="font-semibold">Date Fulfilled:</span> <ClientOnlyDate date={viewingRequisition.dateIssued} /></p>}
                            </div>
                            <h4 className="font-semibold text-md mt-2">Requested Items:</h4>
                            {viewingRequisition.items.length > 0 ? (
                                <div className="overflow-x-auto">
                                    <Table>
                                        <TableHeader><TableRow><TableHead>Item</TableHead><TableHead>Description</TableHead><TableHead>Unit</TableHead><TableHead className="text-right">Quantity</TableHead></TableRow></TableHeader>
                                        <TableBody>
                                            {viewingRequisition.items.map((item, idx) => (
                                                <TableRow key={item.itemId || `new-${idx}`}>
                                                    <TableCell>{item.itemName} {item.itemId ? '' : <Badge variant="outline">New</Badge>}</TableCell>
                                                    <TableCell className="text-muted-foreground">{item.itemDescription || '-'}</TableCell>
                                                    <TableCell>{item.itemUnit || '-'}</TableCell>
                                                    <TableCell className="text-right">{item.quantityRequested}</TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            ) : <p className="text-muted-foreground">No items requested.</p>}
                        </div>
                    ) : <p className="text-muted-foreground">Loading details...</p>}
                    <DialogFooter>
                        <DialogClose asChild><Button type="button" variant="outline">Close</Button></DialogClose>
                    </DialogFooter>
                </DialogContent>
            </Dialog>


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

