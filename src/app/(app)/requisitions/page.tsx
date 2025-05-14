
'use client';

import * as React from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MoreHorizontal, PlusCircle, FileEdit, Trash2, Eye, CheckCircle, XCircle, ChevronLeft, ChevronRight, Truck, Save, FilePenLine, FileDown, Upload, Lock, Unlock } from "lucide-react"; 
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator, // Added import
    DropdownMenuTrigger,
    DropdownMenuGroup,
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
import { useRequisitionStore, useInventoryStore, useSettingsStore, useUIDialogStore, useFulfillmentStore } from '@/lib/store';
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
import { Form, RHFFormProvider } from "@/components/ui/form";
import { ClientOnlyDate } from '@/components/client-only-date';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from "@/components/ui/checkbox";
// import { logAuditEvent, useCurrentUserIdentity } from '@/lib/audit-logger'; // Audit logging disabled
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { requisitionFormSchema, type RequisitionFormValues } from '@/lib/schemas';
import { RequisitionForm, defaultRequisitionFormValues } from '@/components/requisition-form'; 
import Link from 'next/link';
import { useRouter as useNextRouter } from 'next/navigation';
import { motion } from "framer-motion";
import { RequisitionImportDialog } from '@/components/requisition-import-dialog'; 
import { exportDataToCSV, downloadTextFile, mockEncrypt, safeFormatDate } from '@/lib/utils'; 


const ITEMS_PER_PAGE = 10;

const pageVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: "easeOut",
    },
  },
};

export default function RequisitionsPage() {
    const { toast } = useToast();
    const router = useNextRouter();
    // const currentUser = useCurrentUserIdentity(); // Audit logging disabled
    const { requisitions, updateRequisitionStatus, deleteRequisition, getRequisitionById, deleteMultipleRequisitions, addRequisition, updateRequisition } = useRequisitionStore();
    const { items: inventoryItems, getItemById: getInventoryItemById } = useInventoryStore();
    const { staffMembers, grades } = useSettingsStore();
    const { fulfillments } = useFulfillmentStore();
    const {
        isAddRequisitionDialogOpen, openAddRequisitionDialog, closeAddRequisitionDialog,
        isEditRequisitionDialogOpen, editingRequisitionId, openEditRequisitionDialog, closeEditRequisitionDialog,
        openAddFulfillmentDialog,
        isRequisitionImportDialogOpen, openRequisitionImportDialog, closeRequisitionImportDialog, 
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
      // logAuditEvent({action: 'VIEW_REQUISITION_LIST', details: 'User viewed requisition list page.', userContext: currentUser}); // Audit logging disabled
    }, []); // Audit logging disabled

    const requisitionToEditOrAmend = React.useMemo(() => { 
        if (!editingRequisitionId) return null;
        return getRequisitionById(editingRequisitionId);
    }, [editingRequisitionId, getRequisitionById]); 


    const requisitionAboutToBeDeleted = requisitionToDeleteId ? getRequisitionById(requisitionToDeleteId) : null;

    const filteredRequisitions = React.useMemo(() => {
        if (!isClient) return [];
        return requisitions.filter(req => {
            const matchesSearch = searchTerm === '' ||
                req.requisitionNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                req.requestedBy.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                req.items.some(item => item.itemName.toLowerCase().includes(searchTerm.toLowerCase()));

            const matchesStatus = statusFilter === 'all' || req.status === statusFilter;

            return matchesSearch && matchesStatus;
        }).sort((a,b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime());
    }, [isClient, requisitions, searchTerm, statusFilter]);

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
            case 'Issued': return 'success';
            case 'Partially Issued': return 'default';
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
            // logAuditEvent({action: 'CREATE_REQUISITION_FAILURE', details: `Invalid requester: Type - ${values.requesterType}, ID - ${values.requesterId}`, status: 'failure', userContext: currentUser, newState: values}); // Audit logging disabled
            toast({ title: "Error", description: "Invalid requester selected.", variant: "destructive" });
            return;
        }
        
        try {
            const newReq = addRequisition({
                requestedBy: { id: requestedBy.id, name: requestedBy.name, type: values.requesterType as 'Staff' | 'Grade' },
                items: values.items, 
                reason: values.reason,
            });
            // logAuditEvent({action: 'CREATE_REQUISITION', details: `Created requisition ${newReq.requisitionNumber}`, status: 'success', userContext: currentUser, targetId: newReq.id, newState: values}); // Audit logging disabled
            toast({ title: "Requisition Submitted", description: "Your request has been successfully submitted for approval." });
            closeAddRequisitionDialog();
        } catch (error: any) {
            // logAuditEvent({action: 'CREATE_REQUISITION_FAILURE', details: `Failed to submit requisition: ${error.message}`, status: 'failure', userContext: currentUser, newState: values}); // Audit logging disabled
            toast({ title: "Error", description: error.message || "Failed to submit requisition. Please try again.", variant: "destructive" });
        }
    };

    const handleOpenEditOrAmendDialog = (requisitionId: string) => {
        const reqToModify = getRequisitionById(requisitionId);
        if (reqToModify) {
            if (!['Pending', 'Rejected', 'Approved'].includes(reqToModify.status)) {
                 // logAuditEvent({action: 'EDIT_AMEND_REQUISITION_NOT_ALLOWED', details: `Attempted to edit/amend requisition ${reqToModify.requisitionNumber} with status ${reqToModify.status}`, status: 'failure', userContext: currentUser, targetId: requisitionId}); // Audit logging disabled
                 toast({
                    title: "Cannot Modify",
                    description: `Requisition ${reqToModify.requisitionNumber} is ${reqToModify.status} and cannot be modified. Only 'Pending', 'Rejected', or 'Approved' requisitions can be.`,
                    variant: "destructive",
                });
                return;
            }
            openEditRequisitionDialog(requisitionId); 
        } else {
            toast({ title: "Error", description: "Requisition not found for modification.", variant: "destructive" });
            // logAuditEvent({action: 'UPDATE_REQUISITION_FAILURE', details: `Requisition not found for edit/amend: ID ${requisitionId}`, status: 'failure', userContext: currentUser}); // Audit logging disabled
        }
    };

    const handleEditOrAmendRequisitionSubmit = (values: RequisitionFormValues) => {
        if (!editingRequisitionId) {
            toast({ title: "Error", description: "Cannot update requisition, original ID not found.", variant: "destructive" });
            // logAuditEvent({action: 'UPDATE_REQUISITION_FAILURE', details: 'editingRequisitionId not found during submit.', status: 'failure', userContext: currentUser, newState: values}); // Audit logging disabled
            return;
        }
        const requisitionToUpdate = getRequisitionById(editingRequisitionId); 
        if (!requisitionToUpdate) {
             toast({ title: "Error", description: "Cannot update requisition, original data not found.", variant: "destructive" });
             // logAuditEvent({action: 'UPDATE_REQUISITION_FAILURE', details: `Original requisition data not found for ID: ${editingRequisitionId}`, status: 'failure', userContext: currentUser, targetId: editingRequisitionId, newState: values}); // Audit logging disabled
            return;
        }

        const oldValues = { ...requisitionToUpdate };
        const requestedBy = values.requesterType === 'Staff'
            ? staffMembers.find(s => s.id === values.requesterId)
            : grades.find(g => g.id === values.requesterId);

        if (!requestedBy) {
            toast({ title: "Error", description: "Invalid requester selected.", variant: "destructive" });
            // logAuditEvent({action: 'UPDATE_REQUISITION_FAILURE', details: `Invalid requester for update: Type - ${values.requesterType}, ID - ${values.requesterId}`, status: 'failure', userContext: currentUser, targetId: editingRequisitionId, previousState: oldValues, newState: values}); // Audit logging disabled
            return;
        }
        
        const operationType = requisitionToUpdate.status === 'Approved' ? 'Amend' : 'Edit';

        try {
            updateRequisition({
                id: editingRequisitionId, 
                requestedBy: { id: requestedBy.id, name: requestedBy.name, type: values.requesterType as 'Staff' | 'Grade' },
                items: values.items, 
                reason: values.reason,
            });
            // logAuditEvent({action: operationType === 'Amend' ? 'AMEND_REQUISITION' : 'UPDATE_REQUISITION', details: `${operationType}ed requisition ${requisitionToUpdate.requisitionNumber}`, status: 'success', userContext: currentUser, targetId: editingRequisitionId, previousState: oldValues, newState: values}); // Audit logging disabled
            toast({ title: `Requisition ${operationType}ed`, description: `Requisition ${requisitionToUpdate.requisitionNumber} has been ${operationType.toLowerCase()}ed and reset to Pending for re-approval.` });
            closeEditRequisitionDialog();
        } catch (error: any) {
             // logAuditEvent({action: operationType === 'Amend' ? 'AMEND_REQUISITION_FAILURE' : 'UPDATE_REQUISITION_FAILURE', details: `Failed to ${operationType.toLowerCase()} requisition ${requisitionToUpdate.requisitionNumber}: ${error.message}`, status: 'failure', userContext: currentUser, targetId: editingRequisitionId, previousState: oldValues, newState: values}); // Audit logging disabled
            toast({ title: `Error ${operationType}ing Requisition`, description: error.message || `Failed to ${operationType.toLowerCase()} requisition. Please try again.`, variant: "destructive" });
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
            // logAuditEvent({action: 'DELETE_REQUISITION', details: `Deleted requisition ${oldReqValue.requisitionNumber}`, status: 'success', userContext: currentUser, targetId: oldReqValue.id, previousState: oldReqValue}); // Audit logging disabled
            toast({ title: "Requisition Deleted", description: `Requisition ${oldReqValue.requisitionNumber} has been deleted.` });
            setIsDeleteRequisitionAlertDialogOpen(false);
            setRequisitionToDeleteId(null);
        }
    };

    const executeBatchDeleteRequisition = () => {
        const requisitionsToDeleteDetails = selectedRequisitionIds.map(id => getRequisitionById(id)).filter(Boolean) as Requisition[];
        deleteMultipleRequisitions(selectedRequisitionIds);
        // logAuditEvent({action: 'BATCH_DELETE_REQUISITIONS', details: `Deleted ${selectedRequisitionIds.length} requisitions. IDs: ${selectedRequisitionIds.join(', ')}`, status: 'success', userContext: currentUser, previousState: requisitionsToDeleteDetails.map(r => ({id: r.id, requisitionNumber: r.requisitionNumber }))}); // Audit logging disabled
        toast({
        title: `${selectedRequisitionIds.length} Requisition(s) Deleted`,
        description: "Selected requisitions have been removed.",
        });
        setIsBatchDeleteRequisitionDialogOpen(false);
        setSelectedRequisitionIds([]);
    };

    const handleSelectAllRequisitions = (checked: boolean | 'indeterminate') => {
        if (checked === true) { 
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
    const isSelectAllRequisitionsChecked = currentRequisitions.length > 0 && selectedRequisitionIds.length === currentRequisitions.length;

    let selectAllRequisitionsCheckedState: boolean | 'indeterminate' = false;
    if (isClient && currentRequisitions.length > 0) {
        if (isSelectAllRequisitionsIndeterminate) {
            selectAllRequisitionsCheckedState = 'indeterminate';
        } else if (isSelectAllRequisitionsChecked) {
            selectAllRequisitionsCheckedState = true;
        }
    }

    const handleExportRequisitions = () => {
      const allRequisitionsForExport = useRequisitionStore.getState().requisitions;
      if (allRequisitionsForExport.length === 0) {
        toast({ title: "No Data", description: "There are no requisitions to export.", variant: "destructive" });
        return;
      }
      const dataToExport = allRequisitionsForExport.flatMap(req => 
        req.items.map(item => ({
          'Requisition No': req.requisitionNumber || '',
          'Date Requested': safeFormatDate(req.dateRequested),
          'Requested By Name': req.requestedBy?.name || '',
          'Requested By Type': req.requestedBy?.type || '',
          'Item Name': item.itemName || '',
          'Item Description': item.itemDescription || '',
          'Item Unit': item.itemUnit || '',
          'Quantity Requested': item.quantityRequested,
          'Quantity Issued': item.quantityIssued || 0,
          'Status': req.status || '',
          'Reason': req.reason || '',
          'Approved By': req.approvedBy || '',
          'Date Approved': safeFormatDate(req.dateApproved),
          'Date Issued': safeFormatDate(req.dateIssued),
          'Amended': req.isAmended ? 'Yes' : 'No',
          'Last Updated': safeFormatDate(req.lastUpdated),
        }))
      );
  
      const now = new Date();
      const dateString = now.toISOString().split('T')[0];
      const timeString = now.toTimeString().split(' ')[0].replace(/:/g, '-');
      const filename = `requisitions_export_${dateString}_${timeString}.csv`;
  
      exportDataToCSV(dataToExport, filename);
      // logAuditEvent({action: 'EXPORT_INVENTORY_CSV', details: `Exported ${requisitions.length} requisitions to CSV. Filename: ${filename}`, status: 'success', userContext: currentUser}); // Audit logging disabled
      toast({ title: "Requisitions Exported", description: "Requisition data has been exported to CSV."});
    };

    const handleExportEncryptedRequisitions = () => {
        const allRequisitions = useRequisitionStore.getState().requisitions;
        if (allRequisitions.length === 0) {
            toast({ title: "No Data", description: "There is no requisition data to encrypt and export.", variant: "destructive" });
            return;
        }
        try {
            const jsonString = JSON.stringify(allRequisitions, null, 2);
            const encryptedString = mockEncrypt(jsonString);

            const now = new Date();
            const dateString = now.toISOString().split('T')[0];
            const timeString = now.toTimeString().split(' ')[0].replace(/:/g, '-');
            const filename = `requisitions_encrypted_${dateString}_${timeString}.json.enc`;

            downloadTextFile(encryptedString, filename, 'application/octet-stream');
            toast({ title: "Encrypted Requisitions Exported", description: "Encrypted requisition data has been exported." });
        } catch (error) {
            console.error("Error during encrypted export:", error);
            toast({ title: "Encryption Error", description: "Could not encrypt and export data.", variant: "destructive" });
        }
    };


    return (
        <motion.div 
          className="flex flex-col gap-6 md:gap-8 text-pretty lg:text-center w-full"
          variants={pageVariants}
          initial="hidden"
          animate="visible"
        >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <h1 className="text-2xl sm:text-3xl font-bold">Requisitions</h1>
                <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                    {selectedRequisitionIds.length > 0 && (
                        <Button variant="destructive" onClick={() => setIsBatchDeleteRequisitionDialogOpen(true)} className="w-full sm:w-auto">
                            <Trash2 className="mr-2 h-4 w-4" /> Delete ({selectedRequisitionIds.length})
                        </Button>
                    )}
                     <Button onClick={openRequisitionImportDialog} variant="outline" className="w-full sm:w-auto">
                        <Upload className="mr-2 h-4 w-4" /> Import Requisitions
                    </Button>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" className="w-full sm:w-auto">
                                <FileDown className="mr-2 h-4 w-4" /> Export Options
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Export Requisitions As</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onSelect={handleExportRequisitions}>
                                <Unlock className="mr-2 h-4 w-4" /> Decrypted (CSV)
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={handleExportEncryptedRequisitions}>
                                <Lock className="mr-2 h-4 w-4" /> Encrypted (JSON)
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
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
                                    <TableHead padding="checkbox" className="w-[40px] sm:w-auto"><Checkbox checked={selectAllRequisitionsCheckedState} onCheckedChange={handleSelectAllRequisitions} aria-label="Select all requisitions on this page" disabled={!isClient || currentRequisitions.length === 0}/></TableHead>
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
                                        <TableRow key={`skeleton-req-${index}`}><TableCell><Skeleton className="h-5 w-5 rounded" /></TableCell><TableCell><Skeleton className="h-5 w-10 rounded" /></TableCell><TableCell><Skeleton className="h-5 w-20 rounded" /></TableCell><TableCell><Skeleton className="h-5 w-24 rounded" /></TableCell><TableCell><Skeleton className="h-5 w-32 rounded" /></TableCell><TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-28 rounded" /></TableCell><TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell><TableCell className="text-right"><Skeleton className="h-8 w-8 rounded" /></TableCell></TableRow>
                                    ))
                                ) : isClient && currentRequisitions.length === 0 && filteredRequisitions.length > 0 ? (
                                     <TableRow><TableCell colSpan={8} className="h-24 text-center">No requisitions found matching your criteria.</TableCell></TableRow>
                                ) : isClient && currentRequisitions.length === 0 && filteredRequisitions.length === 0 ? (
                                    <TableRow><TableCell colSpan={8} className="h-24 text-center">No requisitions defined. Create one to get started.</TableCell></TableRow>
                                ) : (
                                    currentRequisitions.map((req, index) => (
                                        <TableRow key={req.id} data-state={selectedRequisitionIds.includes(req.id) ? "selected" : ""}><TableCell padding="checkbox"><Checkbox checked={selectedRequisitionIds.includes(req.id)} onCheckedChange={(checked) => handleSelectRequisition(req.id, Boolean(checked))} aria-label={`Select requisition ${req.requisitionNumber}`}/></TableCell><TableCell>{startIndex + index + 1}</TableCell>
                                        <TableCell className="font-medium">
                                            {req.requisitionNumber}
                                            {req.isAmended && <Badge variant="outline" className="ml-2 text-xs">Amended</Badge>}
                                        </TableCell>
                                        <TableCell><ClientOnlyDate date={req.dateRequested} /></TableCell><TableCell>{req.requestedBy.name} ({req.requestedBy.type})</TableCell><TableCell className="hidden md:table-cell">{req.items.map(item => `${item.itemName} (${item.quantityRequested}${item.itemUnit ? ` ${item.itemUnit}`: ''})`).join(', ').substring(0,50) + (req.items.map(item => `${item.itemName} (${item.quantityRequested})`).join(', ').length > 50 ? '...' : '')}</TableCell><TableCell><Badge variant={getStatusBadgeVariant(req.status)} className="whitespace-nowrap">{req.status}</Badge></TableCell><TableCell className="text-right"><DropdownMenu><DropdownMenuTrigger asChild><Button aria-haspopup="true" size="icon" variant="ghost"><MoreHorizontal className="h-4 w-4" /><span className="sr-only">Toggle menu</span></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuLabel>Actions</DropdownMenuLabel><DropdownMenuItem onClick={() => handleOpenViewDialog(req.id)}><Eye className="mr-2 h-4 w-4" /> View Details</DropdownMenuItem>
                                                        {(req.status === 'Pending' || req.status === 'Rejected') && (<DropdownMenuItem onClick={() => handleOpenEditOrAmendDialog(req.id)}><FileEdit className="mr-2 h-4 w-4" /> Edit Requisition</DropdownMenuItem>)}
                                                        {req.status === 'Approved' && (<DropdownMenuItem onClick={() => handleOpenEditOrAmendDialog(req.id)}><FilePenLine className="mr-2 h-4 w-4" /> Amend Requisition</DropdownMenuItem>)}
                                                         {(req.status === 'Approved' || req.status === 'Partially Issued') && (<><DropdownMenuSeparator /><DropdownMenuItem onClick={() => { openAddFulfillmentDialog(req.id); router.push('/fulfillment'); }}><Truck className="mr-2 h-4 w-4" /> Fulfill Items</DropdownMenuItem></>)}
                                                        {(req.status === 'Pending' || req.status === 'Rejected' || req.status === 'Issued' ) && (<><DropdownMenuSeparator /><DropdownMenuItem onSelect={() => handleDeleteConfirmation(req.id)} className="text-destructive focus:text-destructive focus:bg-destructive/10"><Trash2 className="mr-2 h-4 w-4" /> Delete</DropdownMenuItem></>)}</DropdownMenuContent></DropdownMenu></TableCell></TableRow>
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
                    <RHFFormProvider {...addRequisitionForm}>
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
                    </RHFFormProvider>
                </DialogContent>
            </Dialog>

            <Dialog open={isEditRequisitionDialogOpen} onOpenChange={(isOpen) => { if (!isOpen) closeEditRequisitionDialog(); }}>
                <DialogContent className="sm:max-w-3xl">
                    <DialogHeader>
                         <DialogTitle>
                            {requisitionToEditOrAmend?.status === 'Approved' ? `Amend Requisition ${requisitionToEditOrAmend?.requisitionNumber}` : `Edit Requisition ${requisitionToEditOrAmend?.requisitionNumber}`}
                        </DialogTitle>
                        <DialogDescription>
                            {requisitionToEditOrAmend?.status === 'Approved' ? 'Update details for this approved requisition. It will be reset to "Pending" for re-approval.' : 'Modify the details for this requisition.'}
                        </DialogDescription>
                    </DialogHeader>
                    {requisitionToEditOrAmend ? (
                        <RHFFormProvider {...editRequisitionForm}>
                            <form onSubmit={editRequisitionForm.handleSubmit(handleEditOrAmendRequisitionSubmit)}>
                                <RequisitionForm
                                    form={editRequisitionForm}
                                    inventoryItems={inventoryItems}
                                    staffMembers={staffMembers}
                                    grades={grades}
                                    isEditing={true}
                                    editingRequisition={requisitionToEditOrAmend}
                                />
                                <DialogFooter className="pt-6">
                                    <DialogClose asChild>
                                        <Button type="button" variant="outline">Cancel</Button>
                                    </DialogClose>
                                    <Button type="submit" disabled={editRequisitionForm.formState.isSubmitting}>
                                        {editRequisitionForm.formState.isSubmitting ? "Saving..." : <><Save className="mr-2 h-4 w-4" /> 
                                            {requisitionToEditOrAmend?.status === 'Approved' ? 'Amend & Re-submit' : 'Save Changes'}
                                        </>}
                                    </Button>
                                </DialogFooter>
                            </form>
                        </RHFFormProvider>
                    ) : (
                        <div className="py-10 text-center text-muted-foreground">Loading requisition details...</div>
                    )}
                </DialogContent>
            </Dialog>

            <Dialog open={isViewRequisitionDialogOpen} onOpenChange={setIsViewRequisitionDialogOpen}>
                <DialogContent className="sm:max-w-xl">
                    <DialogHeader>
                        <DialogTitle>Requisition Details: {viewingRequisition?.requisitionNumber} {viewingRequisition?.isAmended && <Badge variant="outline" className="ml-2 text-xs">Amended</Badge>}</DialogTitle>
                        <DialogDescription>
                            Details for requisition submitted on <ClientOnlyDate date={viewingRequisition?.dateRequested || new Date()} />.
                        </DialogDescription>
                    </DialogHeader>
                    {viewingRequisition ? (
                        <div className="grid gap-4 py-4 max-h-[60vh] overflow-y-auto pr-2">
                             <div className="space-y-1">
                                <p><span className="font-semibold">Requested By:</span> {viewingRequisition.requestedBy.name} ({viewingRequisition.requestedBy.type})</p>
                                <div className="flex items-center"><strong className="font-semibold mr-1">Status:</strong> <Badge variant={getStatusBadgeVariant(viewingRequisition.status)}>{viewingRequisition.status}</Badge></div>
                                {viewingRequisition.reason && <p><span className="font-semibold">Reason:</span> {viewingRequisition.reason}</p>}
                                {viewingRequisition.approvedBy && <p><span className="font-semibold">Approved By:</span> {staffMembers.find(s=>s.id === viewingRequisition.approvedBy)?.name || viewingRequisition.approvedBy}</p>}
                                {viewingRequisition.dateApproved && <p><span className="font-semibold">Date Approved:</span> <ClientOnlyDate date={viewingRequisition.dateApproved} /></p>}
                                {viewingRequisition.dateIssued && <p><span className="font-semibold">Date Fulfilled:</span> <ClientOnlyDate date={viewingRequisition.dateIssued} /></p>}
                            </div>
                            <h4 className="font-semibold text-md mt-2">Requested Items:</h4>
                            {viewingRequisition.items.length > 0 ? (
                                <div className="overflow-x-auto">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Item</TableHead>
                                                <TableHead>Description</TableHead>
                                                <TableHead>Unit</TableHead>
                                                <TableHead className="text-right">Requested</TableHead>
                                                {(viewingRequisition.status === 'Partially Issued' || viewingRequisition.status === 'Issued') && (
                                                    <>
                                                        <TableHead className="text-right">Issued</TableHead>
                                                        <TableHead className="text-right">Remaining</TableHead>
                                                    </>
                                                )}
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {viewingRequisition.items.map((item, idx) => {
                                                let totalIssuedForItem = 0;
                                                if (viewingRequisition.status === 'Partially Issued' || viewingRequisition.status === 'Issued') {
                                                    totalIssuedForItem = fulfillments
                                                        .filter(ful => ful.requisitionId === viewingRequisition.id && Array.isArray(ful.items) && ful.items.some(fi => fi.itemId === item.itemId || (!item.itemId && fi.itemName === item.itemName)))
                                                        .reduce((sum, ful) => sum + (ful.items.find(fi => fi.itemId === item.itemId || (!item.itemId && fi.itemName === item.itemName))?.quantityIssued || 0), 0);
                                                }
                                                const quantityRemaining = item.quantityRequested - totalIssuedForItem;

                                                return (
                                                    <TableRow key={item.itemId || `new-${idx}`}>
                                                        <TableCell>{item.itemName} {item.itemId ? '' : <Badge variant="outline">New</Badge>}</TableCell>
                                                        <TableCell className="text-muted-foreground">{item.itemDescription || '-'}</TableCell>
                                                        <TableCell>{item.itemUnit || '-'}</TableCell>
                                                        <TableCell className="text-right">{item.quantityRequested}</TableCell>
                                                        {(viewingRequisition.status === 'Partially Issued' || viewingRequisition.status === 'Issued') && (
                                                            <>
                                                                <TableCell className="text-right">{totalIssuedForItem}</TableCell>
                                                                <TableCell className="text-right">{quantityRemaining < 0 ? 0 : quantityRemaining}</TableCell>
                                                            </>
                                                        )}
                                                    </TableRow>
                                                );
                                            })}
                                        </TableBody>
                                    </Table>
                                </div>
                            ) : <p className="text-muted-foreground">No items requested.</p>}
                        </div>
                    ) : <p className="text-muted-foreground">Loading details...</p>}
                    <DialogFooter className="pt-4">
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

            <RequisitionImportDialog 
                isOpen={isRequisitionImportDialogOpen}
                onClose={closeRequisitionImportDialog}
            />

        </motion.div>
    );
}
