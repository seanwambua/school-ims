${'use client';

import * as React from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MoreHorizontal, PlusCircle, Eye, Printer, FileDown, ChevronLeft, ChevronRight, Trash2, Truck, ListChecks, Zap, Package, CheckCircle, XCircle, FileText, Upload } from "lucide-react";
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
import { useFulfillmentStore, useInventoryStore, useSettingsStore, useRequisitionStore, useUIDialogStore } from '@/lib/store';
import type { Fulfillment, FulfillmentType, Item, Requisition, StaffMember, Grade, RequisitionStatus } from "@/lib/types";
import { ClientOnlyDate } from '@/components/client-only-date';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from "@/components/ui/checkbox";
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
import { useToast } from '@/hooks/use-toast';
// import { logAuditEvent, useCurrentUserIdentity } from '@/lib/audit-logger'; // Audit logging disabled
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { fulfillmentFormSchema, type FulfillmentFormValues } from '@/lib/schemas';
import { FulfillmentForm, baseDefaultFulfillmentFormValues } from '@/components/fulfillment-form'; 
import Link from 'next/link';
import { FulfillmentImportDialog } from '@/components/fulfillment-import-dialog';
import { useRouter as useNextRouter } from 'next/navigation';
import { RequisitionSummaryCard } from '@/components/requisition-summary-card';
import { motion as fm } from "framer-motion"; // Aliased import
import { exportDataToCSV } from '@/lib/utils'; 


const FULFILLMENTS_PER_PAGE = 10;
const REQUISITIONS_PER_PAGE = 5;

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

export default function FulfillmentPage() {
    const { fulfillments, deleteFulfillment, deleteMultipleFulfillments, addFulfillment: addFulfillmentToStore, getFulfillmentsByRequisitionId } = useFulfillmentStore();
    const { getItemById, updateItem: updateInventoryItem, items: inventoryItems } = useInventoryStore();
    const { staffMembers, grades } = useSettingsStore();
    const { requisitions, getRequisitionById, updateRequisitionStatus, deleteRequisition } = useRequisitionStore();
    const router = useNextRouter();
    // const currentUser = useCurrentUserIdentity(); // Audit logging disabled
    const {
        isAddFulfillmentDialogOpen, openAddFulfillmentDialog, closeAddFulfillmentDialog, fulfillingRequisitionId,
        isFulfillmentImportDialogOpen, openFulfillmentImportDialog, closeFulfillmentImportDialog
    } = useUIDialogStore();

    const { toast } = useToast();
    const [currentFulfillmentPage, setCurrentFulfillmentPage] = React.useState(1);
    const [currentRequisitionPage, setCurrentRequisitionPage] = React.useState(1);
    const [searchTermFulfillments, setSearchTermFulfillments] = React.useState('');
    const [typeFilterFulfillments, setTypeFilterFulfillments] = React.useState<FulfillmentType | 'all'>('all');
    const [searchTermRequisitions, setSearchTermRequisitions] = React.useState('');
    const [statusFilterRequisitions, setStatusFilterRequisitions] = React.useState<RequisitionStatus | 'all'>('all');

    const [isClient, setIsClient] = React.useState(false);
    const [isSummaryLoading, setIsSummaryLoading] = React.useState(true);


    const [selectedFulfillmentIds, setSelectedFulfillmentIds] = React.useState<string[]>([]);
    const [isBatchDeleteFulfillmentDialogOpen, setIsBatchDeleteFulfillmentDialogOpen] = React.useState(false);

    const [viewingFulfillment, setViewingFulfillment] = React.useState<Fulfillment | null>(null);
    const [isViewFulfillmentDialogOpen, setIsViewFulfillmentDialogOpen] = React.useState(false);

    const [viewingRequisition, setViewingRequisition] = React.useState<Requisition | null>(null);
    const [isViewRequisitionDialogOpen, setIsViewRequisitionDialogOpen] = React.useState(false);

    const [isDeleteRequisitionAlertDialogOpen, setIsDeleteRequisitionAlertDialogOpen] = React.useState(false);
    const [requisitionToDeleteId, setRequisitionToDeleteId] = React.useState<string | null>(null);
    const requisitionAboutToBeDeleted = requisitionToDeleteId ? getRequisitionById(requisitionToDeleteId) : null;


    const addFulfillmentForm = useForm<FulfillmentFormValues>({
        resolver: zodResolver(fulfillmentFormSchema),
        defaultValues: baseDefaultFulfillmentFormValues, 
    });

    React.useEffect(() => {
        setIsClient(true);
        setIsSummaryLoading(false); 
        // logAuditEvent({action: 'VIEW_FULFILLMENT_LOG', details: 'User viewed fulfillment & actionable requisitions page.', userContext: currentUser}); // Audit logging disabled
    }, []); // currentUser removed from deps as audit logging is disabled

    const linkedRequisitionForDialog = React.useMemo(() => {
      if (!fulfillingRequisitionId) return null;
      return getRequisitionById(fulfillingRequisitionId);
    }, [fulfillingRequisitionId, getRequisitionById]);


    const filteredFulfillments = React.useMemo(() => {
        if (!isClient) return [];
        return fulfillments.filter(fulfillment => {
            const matchesSearch = searchTermFulfillments === '' ||
                fulfillment.itemName.toLowerCase().includes(searchTermFulfillments.toLowerCase()) ||
                fulfillment.issuedTo.name.toLowerCase().includes(searchTermFulfillments.toLowerCase()) ||
                (fulfillment.requisitionId && getRequisitionById(fulfillment.requisitionId)?.requisitionNumber.toLowerCase().includes(searchTermFulfillments.toLowerCase())) ||
                (fulfillment.notes && fulfillment.notes.toLowerCase().includes(searchTermFulfillments.toLowerCase()));
            const matchesType = typeFilterFulfillments === 'all' || fulfillment.type === typeFilterFulfillments;
            return matchesSearch && matchesType;
        }).sort((a,b) => new Date(b.dateIssued).getTime() - new Date(a.dateIssued).getTime());
    }, [isClient, fulfillments, searchTermFulfillments, typeFilterFulfillments, getRequisitionById]);

    const actionableRequisitions = React.useMemo(() => {
        if (!isClient) return [];
        return requisitions.filter(req => {
            const isActionableStatus = req.status === 'Pending' || req.status === 'Approved' || req.status === 'Partially Issued';
            const matchesSearch = searchTermRequisitions === '' ||
                req.requisitionNumber.toLowerCase().includes(searchTermRequisitions.toLowerCase()) ||
                req.requestedBy.name.toLowerCase().includes(searchTermRequisitions.toLowerCase()) ||
                req.items.some(item => item.itemName.toLowerCase().includes(searchTermRequisitions.toLowerCase()));
            const matchesStatus = statusFilterRequisitions === 'all' || req.status === statusFilterRequisitions;
            return isActionableStatus && matchesSearch && matchesStatus;
        }).sort((a,b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime());
    }, [isClient, requisitions, searchTermRequisitions, statusFilterRequisitions]);

    const fulfillmentMetrics = React.useMemo(() => {
        if (!isClient) return { totalFulfillments: 0, requisitionFulfillments: 0, impromptuFulfillments: 0, totalQuantityIssued: 0, pendingApprovals: 0 };
        const reqCount = filteredFulfillments.filter(f => f.type === 'Requisition').length;
        const impCount = filteredFulfillments.filter(f => f.type === 'Impromptu').length;
        const totalQty = filteredFulfillments.reduce((sum, f) => sum + f.quantityIssued, 0);
        const pendingApprovalCount = actionableRequisitions.filter(r => r.status === 'Pending').length;
        return {
            totalFulfillments: filteredFulfillments.length,
            requisitionFulfillments: reqCount,
            impromptuFulfillments: impCount,
            totalQuantityIssued: totalQty,
            pendingApprovals: pendingApprovalCount
        };
    }, [isClient, filteredFulfillments, actionableRequisitions]);


    const totalFulfillmentPages = Math.ceil(filteredFulfillments.length / FULFILLMENTS_PER_PAGE);
    const fulfillmentStartIndex = (currentFulfillmentPage - 1) * FULFILLMENTS_PER_PAGE;
    const fulfillmentEndIndex = fulfillmentStartIndex + FULFILLMENTS_PER_PAGE;
    const currentFulfillmentRecords = filteredFulfillments.slice(fulfillmentStartIndex, fulfillmentEndIndex);

    const totalRequisitionPages = Math.ceil(actionableRequisitions.length / REQUISITIONS_PER_PAGE);
    const requisitionStartIndex = (currentRequisitionPage - 1) * REQUISITIONS_PER_PAGE;
    const requisitionEndIndex = requisitionStartIndex + REQUISITIONS_PER_PAGE;
    const currentActionableRequisitions = actionableRequisitions.slice(requisitionStartIndex, requisitionEndIndex);


    const handlePreviousFulfillmentPage = () => { setCurrentFulfillmentPage((prev) => Math.max(prev - 1, 1)); setSelectedFulfillmentIds([]); };
    const handleNextFulfillmentPage = () => { setCurrentFulfillmentPage((prev) => Math.min(prev + 1, totalFulfillmentPages)); setSelectedFulfillmentIds([]); };
    const handleSearchFulfillmentsChange = (event: React.ChangeEvent<HTMLInputElement>) => { setSearchTermFulfillments(event.target.value); setCurrentFulfillmentPage(1); };
    const handleTypeFulfillmentsChange = (value: string) => { setTypeFilterFulfillments(value as FulfillmentType | 'all'); setCurrentFulfillmentPage(1); };

    const handlePreviousRequisitionPage = () => { setCurrentRequisitionPage((prev) => Math.max(prev - 1, 1)); };
    const handleNextRequisitionPage = () => { setCurrentRequisitionPage((prev) => Math.min(prev + 1, totalRequisitionPages)); };
    const handleSearchRequisitionsChange = (event: React.ChangeEvent<HTMLInputElement>) => { setSearchTermRequisitions(event.target.value); setCurrentRequisitionPage(1); };
    const handleStatusRequisitionsChange = (value: string) => { setStatusFilterRequisitions(value as RequisitionStatus | 'all'); setCurrentRequisitionPage(1); };

    const handleOpenDialogAndSetReqId = (requisitionId?: string) => {
        addFulfillmentForm.reset(baseDefaultFulfillmentFormValues);
        openAddFulfillmentDialog(requisitionId);
    };

    const handleApproveRequisition = (reqId: string) => {
        updateRequisitionStatus(reqId, 'Approved', 'staff-admin-mock');
        // logAuditEvent({action: 'APPROVE_REQUISITION', details: `Approved requisition ${getRequisitionById(reqId)?.requisitionNumber}`, status: 'success', userContext: currentUser, targetId: reqId}); // Audit logging disabled
        toast({ title: "Requisition Approved", description: `Requisition ${getRequisitionById(reqId)?.requisitionNumber} approved.`});
    };

    const handleRejectRequisition = (reqId: string) => {
        updateRequisitionStatus(reqId, 'Rejected');
        // logAuditEvent({action: 'REJECT_REQUISITION', details: `Rejected requisition ${getRequisitionById(reqId)?.requisitionNumber}`, status: 'success', userContext: currentUser, targetId: reqId}); // Audit logging disabled
        toast({ title: "Requisition Rejected", description: `Requisition ${getRequisitionById(reqId)?.requisitionNumber} rejected.`, variant: "destructive"});
    };

    const handleDeleteRequisitionConfirmation = (currentRequisitionId: string) => {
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

    const getRequisitionStatusBadgeVariant = (status: RequisitionStatus) => {
        switch (status) {
            case 'Pending': return 'secondary';
            case 'Approved': return 'outline';
            case 'Issued': return 'success';
            case 'Partially Issued': return 'default';
            case 'Rejected': return 'destructive';
            default: return 'secondary';
        }
    };

    const handleOpenRequisitionViewDialog = (reqId: string) => {
        const req = getRequisitionById(reqId);
        if (req) {
            setViewingRequisition(req);
            setIsViewRequisitionDialogOpen(true);
        }
    };


    const handleAddFulfillmentSubmit = (values: FulfillmentFormValues) => {
        const issuedTo = values.recipientType === 'Staff'
            ? staffMembers.find(s => s.id === values.recipientId)
            : grades.find(g => g.id === values.recipientId);

        if (!issuedTo) {
            // logAuditEvent({action: 'CREATE_FULFILLMENT_FAILURE', details: `Invalid recipient: Type - ${values.recipientType}, ID - ${values.recipientId}`, status: 'failure', userContext: currentUser, newState: values}); // Audit logging disabled
            toast({ title: "Error", description: "Invalid recipient selected.", variant: "destructive" });
            return;
        }

        const itemsToProcess = values.items.filter(item => item.quantityIssued > 0);

        if (itemsToProcess.length === 0) {
            toast({ title: "No Items to Fulfill", description: "Please specify a quantity greater than 0 for at least one item.", variant: "destructive" });
            // logAuditEvent({action: values.requisitionId ? 'PROCESS_REQUISITION_FULFILLMENT_FAILURE' : 'CREATE_IMPROMPTU_FULFILLMENT_FAILURE', details: 'No items with quantity > 0 submitted.', status: 'failure', userContext: currentUser, targetId: values.requisitionId, newState: values}); // Audit logging disabled
            return;
        }

        for (const fulfilledItem of itemsToProcess) {
            const stockItem = getItemById(fulfilledItem.itemId);
            if (!stockItem || stockItem.quantity < fulfilledItem.quantityIssued) {
                // logAuditEvent({action: 'CREATE_FULFILLMENT_FAILURE', details: `Insufficient stock for item ID ${fulfilledItem.itemId}. Required: ${fulfilledItem.quantityIssued}, Available: ${stockItem?.quantity || 0}`, status: 'failure', userContext: currentUser, targetId: fulfilledItem.itemId, newState: values}); // Audit logging disabled
                toast({ title: "Insufficient Stock", description: `Not enough stock for "${stockItem?.name || fulfilledItem.itemId}". Available: ${stockItem?.quantity || 0}. Quantity requested: ${fulfilledItem.quantityIssued}`, variant: "destructive" });
                return;
            }
        }

        try {
            const fulfilledItemsDetailsForLog: any[] = [];
            itemsToProcess.forEach(fulfilledItem => {
                 const stockItem = getItemById(fulfilledItem.itemId);
                 if (stockItem) { // Should always be true due to prior check, but good for safety
                    const newFulfillment = addFulfillmentToStore({
                        itemId: fulfilledItem.itemId, itemName: stockItem.name, quantityIssued: fulfilledItem.quantityIssued,
                        issuedTo: { id: issuedTo.id, name: issuedTo.name, type: values.recipientType as 'Staff' | 'Grade' },
                        issuedBy: "staff-current-user-mock", // Replace with actual current user
                        type: values.requisitionId ? 'Requisition' : 'Impromptu',
                        requisitionId: values.requisitionId, notes: values.notes,
                    });
                    fulfilledItemsDetailsForLog.push({itemId: newFulfillment.itemId, itemName: newFulfillment.itemName, quantity: newFulfillment.quantityIssued});
                    updateInventoryItem(stockItem.id, { quantity: stockItem.quantity - fulfilledItem.quantityIssued });
                 }
            });

            if (values.requisitionId) {
                const requisition = getRequisitionById(values.requisitionId);
                if (requisition) {
                    const allFulfillmentsForThisReq = getFulfillmentsByRequisitionId(values.requisitionId); // This now includes the newly added fulfillments

                    let allItemsInReqFullyFulfilled = true;
                    let atLeastOneItemInReqHasSomeFulfillment = false;

                    for (const reqItem of requisition.items) {
                        const totalIssuedForThisReqItem = allFulfillmentsForThisReq
                            .filter(f => {
                                if (reqItem.itemId) return f.itemId === reqItem.itemId;
                                return f.itemName === reqItem.itemName; // Match by name if req item was "new"
                            })
                            .reduce((sum, f) => sum + f.quantityIssued, 0);

                        if (totalIssuedForThisReqItem < reqItem.quantityRequested) {
                            allItemsInReqFullyFulfilled = false;
                        }
                        if (totalIssuedForThisReqItem > 0) {
                            atLeastOneItemInReqHasSomeFulfillment = true;
                        }
                    }
                    
                    if (allItemsInReqFullyFulfilled) {
                        if (requisition.status !== 'Issued') {
                           updateRequisitionStatus(values.requisitionId, 'Issued');
                           // logAuditEvent({action: 'PROCESS_REQUISITION_FULFILLMENT', details: `Requisition ${requisition.requisitionNumber} fully issued.`, status: 'success', userContext: currentUser, targetId: values.requisitionId}); // Audit logging disabled
                        }
                    } else if (atLeastOneItemInReqHasSomeFulfillment) {
                        if (requisition.status !== 'Partially Issued') {
                            updateRequisitionStatus(values.requisitionId, 'Partially Issued');
                            // logAuditEvent({action: 'PROCESS_REQUISITION_FULFILLMENT', details: `Requisition ${requisition.requisitionNumber} partially issued.`, status: 'success', userContext: currentUser, targetId: values.requisitionId}); // Audit logging disabled
                        }
                    }
                    // If no items were fulfilled (e.g., all requested quantities were 0 in the form),
                    // the requisition status remains as it was (e.g., 'Approved').
                }
            }
            // logAuditEvent({action: values.requisitionId ? 'PROCESS_REQUISITION_FULFILLMENT' : 'CREATE_IMPROMPTU_FULFILLMENT', details: `Items fulfilled to ${issuedTo.name}. Items: ${JSON.stringify(fulfilledItemsDetailsForLog)}`, status: 'success', userContext: currentUser, targetId: values.requisitionId, newState: values}); // Audit logging disabled
            toast({ title: "Items Fulfilled", description: "The fulfillment has been recorded and stock updated." });
            closeAddFulfillmentDialog();
        } catch (error: any) {
            // logAuditEvent({action: values.requisitionId ? 'PROCESS_REQUISITION_FULFILLMENT_FAILURE' : 'CREATE_IMPROMPTU_FULFILLMENT_FAILURE', details: `Failed to record fulfillment: ${error.message}`, status: 'failure', userContext: currentUser, targetId: values.requisitionId, newState: values}); // Audit logging disabled
            toast({ title: "Error", description: "Failed to record fulfillment. Please try again.", variant: "destructive" });
        }
    };


    const executeBatchDeleteFulfillment = () => {
        const fulfillmentsToDeleteDetails = selectedFulfillmentIds.map(id => fulfillments.find(f => f.id === id)).filter(Boolean) as Fulfillment[];
        deleteMultipleFulfillments(selectedFulfillmentIds);
        // logAuditEvent({action: 'BATCH_DELETE_FULFILLMENTS', details: `Deleted ${selectedFulfillmentIds.length} fulfillment records.`, status: 'success', userContext: currentUser, previousState: fulfillmentsToDeleteDetails.map(f => ({ id: f.id, itemName: f.itemName, quantityIssued: f.quantityIssued }))}); // Audit logging disabled
        toast({ title: `${selectedFulfillmentIds.length} Fulfillment Record(s) Deleted`, description: "Selected fulfillment records have been removed." });
        setIsBatchDeleteFulfillmentDialogOpen(false); setSelectedFulfillmentIds([]);
    };

    const handleSelectAllFulfillments = (checked: boolean | 'indeterminate') => {
      if (checked === true) setSelectedFulfillmentIds(currentFulfillmentRecords.map(f => f.id));
      else setSelectedFulfillmentIds([]);
    };
    const handleSelectFulfillment = (fulfillmentId: string, checked: boolean) => { setSelectedFulfillmentIds(checked ? [...selectedFulfillmentIds, fulfillmentId] : selectedFulfillmentIds.filter(id => id !== fulfillmentId)); };
    const handleOpenViewFulfillmentDialog = (fulfillmentId: string) => { const fulfillment = fulfillments.find(f => f.id === fulfillmentId); if(fulfillment){ setViewingFulfillment(fulfillment); setIsViewFulfillmentDialogOpen(true); }};

    const isSelectAllFulfillmentsIndeterminate = selectedFulfillmentIds.length > 0 && selectedFulfillmentIds.length < currentFulfillmentRecords.length;
    const isSelectAllFulfillmentsChecked = currentFulfillmentRecords.length > 0 && selectedFulfillmentIds.length === currentFulfillmentRecords.length;
    
    let selectAllFulfillmentsCheckedState: boolean | 'indeterminate' = false;
    if (isClient){ 
        if (isSelectAllFulfillmentsIndeterminate) selectAllFulfillmentsCheckedState = 'indeterminate'; 
        else if (isSelectAllFulfillmentsChecked) selectAllFulfillmentsCheckedState = true; 
    }

    const handleExportFulfillments = () => {
        if (filteredFulfillments.length === 0) {
          toast({ title: "No Data", description: "There are no fulfillment records to export.", variant: "destructive" });
          return;
        }
        const dataToExport = filteredFulfillments.map(f => ({
          'Fulfillment ID': f.id,
          'Date Issued': f.dateIssued.toISOString().split('T')[0],
          'Item Name': f.itemName,
          'Quantity Issued': f.quantityIssued,
          'Issued To Name': f.issuedTo.name,
          'Issued To Type': f.issuedTo.type,
          'Issued By': f.issuedBy,
          'Fulfillment Type': f.type,
          'Requisition No.': f.requisitionId ? getRequisitionById(f.requisitionId)?.requisitionNumber || 'N/A' : 'N/A',
          'Notes': f.notes || '',
          'Last Updated': f.lastUpdated.toISOString().split('T')[0],
        }));
    
        const now = new Date();
        const dateString = now.toISOString().split('T')[0];
        const timeString = now.toTimeString().split(' ')[0].replace(/:/g, '-');
        const filename = `fulfillments_export_${dateString}_${timeString}.csv`;
    
        exportDataToCSV(dataToExport, filename);
        // logAuditEvent({action: 'EXPORT_INVENTORY_CSV', details: `Exported ${filteredFulfillments.length} fulfillment records to CSV. Filename: ${filename}`, status: 'success', userContext: currentUser}); // Audit logging disabled
        toast({ title: "Fulfillments Exported", description: "Fulfillment data has been exported to CSV."});
      };
    

    return (
        <>
            <fm.div 
            className="flex flex-col gap-6 md:gap-8 text-pretty lg:text-center w-full"
            variants={pageVariants}
            initial="hidden"
            animate="visible"
            >
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <h1 className="text-2xl sm:text-3xl font-bold">Fulfillment Center</h1>
                    <div className="flex gap-2 w-full sm:w-auto">
                        <Button onClick={openFulfillmentImportDialog} variant="outline" className="w-full sm:w-auto">
                            <Upload className="mr-2 h-4 w-4" /> Import Fulfillments
                        </Button>
                        <Button onClick={() => handleOpenDialogAndSetReqId()} className="w-full sm:w-auto"> <PlusCircle className="mr-2 h-4 w-4" /> New Impromptu Fulfillment </Button>
                    </div>
                </div>

                <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-5">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Pending Approvals</CardTitle>
                            <FileText className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent className="pt-2">
                            <div className="text-2xl font-bold">
                                {isClient ? fulfillmentMetrics.pendingApprovals : <Skeleton className="h-8 w-12 inline-block" />}
                            </div>
                            <p className="text-xs text-muted-foreground">Requisitions needing review</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total Fulfillments</CardTitle>
                            <Truck className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent className="pt-2">
                            <div className="text-2xl font-bold">
                                {isClient ? fulfillmentMetrics.totalFulfillments : <Skeleton className="h-8 w-12 inline-block" />}
                            </div>
                            <p className="text-xs text-muted-foreground">Line items matching filters</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Via Requisition</CardTitle>
                            <ListChecks className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent className="pt-2">
                            <div className="text-2xl font-bold">
                                {isClient ? fulfillmentMetrics.requisitionFulfillments : <Skeleton className="h-8 w-12 inline-block" />}
                            </div>
                            <p className="text-xs text-muted-foreground">Linked to requisitions</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Impromptu</CardTitle>
                            <Zap className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent className="pt-2">
                            <div className="text-2xl font-bold">
                                {isClient ? fulfillmentMetrics.impromptuFulfillments : <Skeleton className="h-8 w-12 inline-block" />}
                            </div>
                            <p className="text-xs text-muted-foreground">Direct fulfillments</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total Qty Issued</CardTitle>
                            <Package className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent className="pt-2">
                            <div className="text-2xl font-bold">
                                {isClient ? fulfillmentMetrics.totalQuantityIssued : <Skeleton className="h-8 w-12 inline-block" />}
                            </div>
                            <p className="text-xs text-muted-foreground">Sum of all item units</p>
                        </CardContent>
                    </Card>
                </div>

                <RequisitionSummaryCard 
                    actionableRequisitions={actionableRequisitions} 
                    inventoryItems={inventoryItems}
                    isLoading={isSummaryLoading || !isClient}
                />

                <Card>
                    <CardHeader>
                        <CardTitle>Actionable Requisitions</CardTitle>
                        <CardDescription>Review pending requisitions or fulfill approved ones.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex flex-col sm:flex-row items-center gap-4 mb-4">
                            <Input
                                placeholder="Search Requisitions..."
                                value={searchTermRequisitions}
                                onChange={handleSearchRequisitionsChange}
                                className="w-full sm:max-w-xs md:max-w-sm"
                            />
                            <Select value={statusFilterRequisitions} onValueChange={handleStatusRequisitionsChange}>
                                <SelectTrigger className="w-full sm:w-[200px]">
                                    <SelectValue placeholder="Filter by status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Actionable</SelectItem>
                                    <SelectItem value="Pending">Pending Approval</SelectItem>
                                    <SelectItem value="Approved">Approved (Ready to Fulfill)</SelectItem>
                                    <SelectItem value="Partially Issued">Partially Issued</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader><TableRow><TableHead className="w-[50px]">No.</TableHead><TableHead>Req No</TableHead><TableHead>Date</TableHead><TableHead>Requested By</TableHead><TableHead className="hidden md:table-cell">Items</TableHead><TableHead>Status</TableHead><TableHead className="text-right"><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader>
                                <TableBody>
                                    {!isClient ? (
                                        Array(REQUISITIONS_PER_PAGE).fill(null).map((_, index) => (
                                            <TableRow key={`skeleton-action-req-${index}`}><TableCell><Skeleton className="h-5 w-10 rounded" /></TableCell><TableCell><Skeleton className="h-5 w-20 rounded" /></TableCell><TableCell><Skeleton className="h-5 w-24 rounded" /></TableCell><TableCell><Skeleton className="h-5 w-32 rounded" /></TableCell><TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-28 rounded" /></TableCell><TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell><TableCell className="text-right"><Skeleton className="h-8 w-8 rounded" ></Skeleton></TableCell></TableRow>
                                        ))
                                    ) : currentActionableRequisitions.length > 0 ? (
                                        currentActionableRequisitions.map((req, index) => (
                                            <TableRow key={req.id}>
                                                <TableCell>{requisitionStartIndex + index + 1}</TableCell>
                                                <TableCell className="font-medium">
                                                    {req.requisitionNumber}
                                                    {req.isAmended && <Badge variant="outline" className="ml-2 text-xs">Amended</Badge>}
                                                </TableCell>
                                                <TableCell><ClientOnlyDate date={req.dateRequested} /></TableCell>
                                                <TableCell>{req.requestedBy.name} ({req.requestedBy.type})</TableCell>
                                                <TableCell className="hidden md:table-cell truncate max-w-xs">{req.items.map(item => `${item.itemName} (${item.quantityRequested})`).join(', ')}</TableCell>
                                                <TableCell><Badge variant={getRequisitionStatusBadgeVariant(req.status)} className="whitespace-nowrap">{req.status}</Badge></TableCell>
                                                <TableCell className="text-right">
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild><Button aria-haspopup="true" size="icon" variant="ghost"><MoreHorizontal className="h-4 w-4" /><span className="sr-only">Requisition actions</span></Button></DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end">
                                                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                            <DropdownMenuItem onClick={() => handleOpenRequisitionViewDialog(req.id)}><Eye className="mr-2 h-4 w-4" /> View Details</DropdownMenuItem>
                                                            {req.status === 'Pending' && (
                                                                <><DropdownMenuSeparator /><DropdownMenuItem onClick={() => handleApproveRequisition(req.id)} className="text-green-600 focus:text-green-700 focus:bg-green-100"><CheckCircle className="mr-2 h-4 w-4" /> Approve</DropdownMenuItem><DropdownMenuItem onClick={() => handleRejectRequisition(req.id)} className="text-destructive focus:text-destructive focus:bg-destructive/10"><XCircle className="mr-2 h-4 w-4" /> Reject</DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem onSelect={() => handleDeleteRequisitionConfirmation(req.id)} className="text-destructive focus:text-destructive focus:bg-destructive/10"><Trash2 className="mr-2 h-4 w-4" /> Delete</DropdownMenuItem></>
                                                            )}
                                                            {(req.status === 'Approved' || req.status === 'Partially Issued') && (<DropdownMenuItem onClick={() => handleOpenDialogAndSetReqId(req.id)}><Truck className="mr-2 h-4 w-4" /> Fulfill Items</DropdownMenuItem>)}
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    ) : (
                                        <TableRow><TableCell colSpan={7} className="h-24 text-center">No requisitions currently needing action.</TableCell></TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                        {isClient && totalRequisitionPages > 1 && (
                            <div className="flex flex-col sm:flex-row items-center justify-between space-y-2 sm:space-y-0 pt-4">
                                <span className="text-sm text-muted-foreground mb-2 sm:mb-0"> Page {currentRequisitionPage} of {totalRequisitionPages} </span> 
                                <div className="flex space-x-2">
                                    <Button variant="outline" size="sm" onClick={handlePreviousRequisitionPage} disabled={currentRequisitionPage === 1}><ChevronLeft className="h-4 w-4 md:mr-1" /><span className="hidden md:inline">Previous</span></Button>
                                    <Button variant="outline" size="sm" onClick={handleNextRequisitionPage} disabled={currentRequisitionPage === totalRequisitionPages}><span className="hidden md:inline">Next</span><ChevronRight className="h-4 w-4 md:ml-1" /></Button>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>


                <div className="flex flex-col sm:flex-row items-center gap-4 mt-8">
                    <Input placeholder="Search Fulfillments..." value={searchTermFulfillments} onChange={handleSearchFulfillmentsChange} className="w-full sm:max-w-xs md:max-w-sm" />
                    <Select value={typeFilterFulfillments} onValueChange={handleTypeFulfillmentsChange}>
                        <SelectTrigger className="w-full sm:w-[180px]"><SelectValue placeholder="Filter by type" /></SelectTrigger>
                        <SelectContent> <SelectItem value="all">All Types</SelectItem> <SelectItem value="Requisition">Requisition</SelectItem> <SelectItem value="Impromptu">Impromptu</SelectItem> </SelectContent>
                    </Select>
                    <Button onClick={handleExportFulfillments} variant="outline" className="w-full sm:w-auto"> <FileDown className="mr-2 h-4 w-4" /> Export Log </Button>
                    {selectedFulfillmentIds.length > 0 && ( <Button variant="destructive" onClick={() => setIsBatchDeleteFulfillmentDialogOpen(true)} className="w-full sm:w-auto"> <Trash2 className="mr-2 h-4 w-4" /> Delete ({selectedFulfillmentIds.length}) </Button> )}
                </div>

                <Card>
                    <CardHeader><CardTitle>Fulfillment History</CardTitle><CardDescription>Record of all items fulfilled from inventory.</CardDescription></CardHeader>
                    <CardContent>
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader><TableRow><TableHead className="w-[40px] sm:w-auto"><Checkbox checked={selectAllFulfillmentsCheckedState} onCheckedChange={handleSelectAllFulfillments} aria-label="Select all fulfillment records on this page" disabled={!isClient || currentFulfillmentRecords.length === 0}/></TableHead><TableHead className="w-[50px]">No.</TableHead><TableHead>Date</TableHead><TableHead>Item Name</TableHead><TableHead className="text-right">Qty</TableHead><TableHead>Fulfilled To</TableHead><TableHead>Type</TableHead><TableHead className="hidden md:table-cell">Req No.</TableHead><TableHead className="hidden lg:table-cell">Notes</TableHead><TableHead className="text-right"><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader>
                                <TableBody>
                                    {!isClient ? ( Array(FULFILLMENTS_PER_PAGE).fill(null).map((_, index) => ( <TableRow key={`skeleton-fulfillment-${index}`}><TableCell><Skeleton className="h-5 w-5 rounded" /></TableCell><TableCell><Skeleton className="h-5 w-10 rounded" ></Skeleton></TableCell><TableCell><Skeleton className="h-5 w-24 rounded" /></TableCell><TableCell><Skeleton className="h-5 w-32 rounded" /></TableCell><TableCell className="text-right"><Skeleton className="h-5 w-10 rounded ml-auto" /></TableCell><TableCell><Skeleton className="h-5 w-28 rounded" /></TableCell><TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell><TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-16 rounded" /></TableCell><TableCell className="hidden lg:table-cell"><Skeleton className="h-5 w-36 rounded" /></TableCell><TableCell className="text-right"><Skeleton className="h-8 w-8 rounded" /></TableCell></TableRow> ))
                                    ) : currentFulfillmentRecords.length > 0 ? ( currentFulfillmentRecords.map((fulfillment, index) => ( <TableRow key={fulfillment.id} data-state={isClient && selectedFulfillmentIds.includes(fulfillment.id) ? "selected" : ""}><TableCell><Checkbox checked={selectedFulfillmentIds.includes(fulfillment.id)} onCheckedChange={(checked) => handleSelectFulfillment(fulfillment.id, Boolean(checked))} aria-label={`Select fulfillment record for ${fulfillment.itemName}`}/></TableCell><TableCell>{fulfillmentStartIndex + index + 1}</TableCell><TableCell><ClientOnlyDate date={fulfillment.dateIssued} /></TableCell><TableCell className="font-medium">{fulfillment.itemName}</TableCell><TableCell className="text-right">{fulfillment.quantityIssued}</TableCell><TableCell>{fulfillment.issuedTo.name} ({fulfillment.issuedTo.type})</TableCell><TableCell><Badge variant={fulfillment.type === 'Requisition' ? 'secondary' : 'outline'} className="whitespace-nowrap">{fulfillment.type}</Badge></TableCell><TableCell className="hidden md:table-cell">{fulfillment.requisitionId ? getRequisitionById(fulfillment.requisitionId)?.requisitionNumber || 'N/A' : 'N/A'}</TableCell><TableCell className="hidden lg:table-cell truncate max-w-xs">{fulfillment.notes ?? '-'}</TableCell><TableCell className="text-right"><DropdownMenu><DropdownMenuTrigger asChild><Button aria-haspopup="true" size="icon" variant="ghost"><MoreHorizontal className="h-4 w-4" /><span className="sr-only">Toggle menu</span></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuLabel>Actions</DropdownMenuLabel><DropdownMenuItem onClick={() => handleOpenViewFulfillmentDialog(fulfillment.id)}><Eye className="mr-2 h-4 w-4" /> View Details</DropdownMenuItem><DropdownMenuItem><Printer className="mr-2 h-4 w-4" /> Print Slip</DropdownMenuItem><DropdownMenuItem onSelect={() => { setSelectedFulfillmentIds([fulfillment.id]); setIsBatchDeleteFulfillmentDialogOpen(true); }} className="text-destructive focus:text-destructive focus:bg-destructive/10"><Trash2 className="mr-2 h-4 w-4" /> Delete Record</DropdownMenuItem></DropdownMenuContent></DropdownMenu></TableCell></TableRow> ))
                                    ) : ( <TableRow><TableCell colSpan={10} className="h-24 text-center">No fulfillment records found matching your criteria.</TableCell></TableRow> )}
                                </TableBody>
                            </Table>
                        </div>
                        {isClient && totalFulfillmentPages > 1 && ( 
                            <div className="flex flex-col sm:flex-row items-center justify-between space-y-2 sm:space-y-0 pt-4"> 
                                <span className="text-sm text-muted-foreground mb-2 sm:mb-0"> Page {currentFulfillmentPage} of {totalFulfillmentPages} </span> 
                                <div className="flex space-x-2"> 
                                    <Button variant="outline" size="sm" onClick={handlePreviousFulfillmentPage} disabled={currentFulfillmentPage === 1}><ChevronLeft className="h-4 w-4 md:mr-1" /><span className="hidden md:inline">Previous</span></Button> 
                                    <Button variant="outline" size="sm" onClick={handleNextFulfillmentPage} disabled={currentFulfillmentPage === totalFulfillmentPages}><span className="hidden md:inline">Next</span><ChevronRight className="h-4 w-4 md:ml-1" /></Button> 
                                </div> 
                            </div> 
                        )}
                    </CardContent>
                </Card>

                <Dialog open={isAddFulfillmentDialogOpen} onOpenChange={(isOpen) => {
                    if (!isOpen) closeAddFulfillmentDialog();
                }}>
                    <DialogContent className="sm:max-w-2xl">
                        <DialogHeader>
                            <DialogTitle>{linkedRequisitionForDialog ? `Fulfill Requisition ${linkedRequisitionForDialog.requisitionNumber}` : "New Impromptu Fulfillment"}</DialogTitle>
                            <DialogDescription>{linkedRequisitionForDialog ? "Adjust quantities as needed before fulfilling." : "Record items fulfilled directly."}</DialogDescription>
                        </DialogHeader>
                        <Form {...addFulfillmentForm}>
                            <form onSubmit={addFulfillmentForm.handleSubmit(handleAddFulfillmentSubmit)}>
                                <FulfillmentForm
                                    key={fulfillingRequisitionId || 'impromptu-fulfillment'} 
                                    form={addFulfillmentForm}
                                    staffMembers={staffMembers}
                                    grades={grades}
                                    linkedRequisition={linkedRequisitionForDialog}
                                />
                                <DialogFooter className="pt-6">
                                    <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
                                    <Button type="submit" disabled={addFulfillmentForm.formState.isSubmitting}>{addFulfillmentForm.formState.isSubmitting ? "Fulfilling..." : "Record Fulfillment"}</Button>
                                </DialogFooter>
                            </form>
                        </Form>
                    </DialogContent>
                </Dialog>

                <Dialog open={isViewFulfillmentDialogOpen} onOpenChange={setIsViewFulfillmentDialogOpen}>
                    <DialogContent className="sm:max-w-lg">
                        <DialogHeader>
                            <DialogTitle>Fulfillment Details</DialogTitle>
                            {viewingFulfillment && (
                                <DialogDescription>
                                    Record for item "{viewingFulfillment.itemName}" fulfilled on <ClientOnlyDate date={viewingFulfillment.dateIssued} />.
                                </DialogDescription>
                            )}
                        </DialogHeader>
                        {viewingFulfillment ? (
                            <div className="grid gap-3 py-4 text-sm">
                                <p><span className="font-semibold">Item:</span> {viewingFulfillment.itemName}</p>
                                <p><span className="font-semibold">Quantity Fulfilled:</span> {viewingFulfillment.quantityIssued}</p>
                                <p><span className="font-semibold">Fulfilled To:</span> {viewingFulfillment.issuedTo.name} ({viewingFulfillment.issuedTo.type})</p>
                                <p><span className="font-semibold">Fulfilled By:</span> {viewingFulfillment.issuedBy}</p>
                                <div className="flex items-center"><span className="font-semibold mr-1">Type:</span> <Badge variant={viewingFulfillment.type === 'Requisition' ? 'secondary' : 'outline'}>{viewingFulfillment.type}</Badge></div>
                                {viewingFulfillment.requisitionId && <p><span className="font-semibold">Requisition No:</span> {getRequisitionById(viewingFulfillment.requisitionId)?.requisitionNumber || viewingFulfillment.requisitionId}</p>}
                                {viewingFulfillment.notes && <p><span className="font-semibold">Notes:</span> {viewingFulfillment.notes}</p>}
                            </div>
                        ) : <p className="text-muted-foreground">Loading details...</p>}
                        <DialogFooter>
                            <Button variant="outline" onClick={() => { toast({title: "Print action", description: "Print slip functionality to be implemented."})}}> <Printer className="mr-2 h-4 w-4" /> Print Slip </Button>
                            <DialogClose asChild><Button type="button">Close</Button></DialogClose>
                        </DialogFooter>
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
                                    <div className="flex items-center"><strong className="font-semibold mr-1">Status:</strong> <Badge variant={getRequisitionStatusBadgeVariant(viewingRequisition.status)}>{viewingRequisition.status}</Badge></div>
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
                                                            .filter(f => {
                                                                if (item.itemId) return f.requisitionId === viewingRequisition.id && f.itemId === item.itemId;
                                                                return f.requisitionId === viewingRequisition.id && f.itemName === item.itemName;
                                                            })
                                                            .reduce((sum, f) => sum + f.quantityIssued, 0);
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
                        <DialogFooter>
                            <DialogClose asChild><Button type="button" variant="outline">Close</Button></DialogClose>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>


                <AlertDialog open={isBatchDeleteFulfillmentDialogOpen} onOpenChange={setIsBatchDeleteFulfillmentDialogOpen}>
                    <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete Selected Fulfillment Records?</AlertDialogTitle><AlertDialogDescription>Are you sure you want to delete {selectedFulfillmentIds.length} fulfillment record(s)? This action cannot be undone.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={executeBatchDeleteFulfillment} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete Records</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
                </AlertDialog>

                {requisitionAboutToBeDeleted && (
                    <AlertDialog open={isDeleteRequisitionAlertDialogOpen} onOpenChange={(isOpen) => {setIsDeleteRequisitionAlertDialogOpen(isOpen); if (!isOpen) setRequisitionToDeleteId(null);}}>
                        <AlertDialogContent>
                            <AlertDialogHeader><AlertDialogTitle>Are you sure?</AlertDialogTitle><AlertDialogDescription>This action cannot be undone. This will permanently delete requisition "{requisitionAboutToBeDeleted.requisitionNumber}".</AlertDialogDescription></AlertDialogHeader>
                            <AlertDialogFooter><AlertDialogCancel onClick={() => {setIsDeleteRequisitionAlertDialogOpen(false); setRequisitionToDeleteId(null);}}>Cancel</AlertDialogCancel><AlertDialogAction onClick={executeDeleteRequisition} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
                        </AlertDialog>
                )}

                <FulfillmentImportDialog
                    isOpen={isFulfillmentImportDialogOpen}
                    onClose={closeFulfillmentImportDialog}
                />
            </fm.div>
        </>
    );
}

}]]$></content>
  </change>
  <change>
    <file>src/components/fulfillment-form.tsx</file>
    <description>Refined FulfillmentForm to better handle linked requisitions:
- `reqItemsForForm` memoization: Ensures items in the linked requisition are correctly processed to determine `quantityToIssue` (considering already issued amounts and stock) and `_maxIssuable`. This pre-fills the form more accurately.
- `React.useEffect` for form population: Updated to rely on the memoized `reqItemsForForm` for populating form fields when a requisition is linked.
- Stock checks within the form: The `quantityToIssue` field now reflects the `maxIssuableForThisInstance` derived from `_maxIssuable` (which considers stock and remaining requested quantity), and provides appropriate user feedback for stock issues or exceeding limits.
- Filtering of `inventoryItems` and `grades`/`staffMembers` to only include those with valid non-empty IDs, preventing issues with empty string values in SelectItem components.</description>
    <content><![CDATA[${'use client';

import * as React from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { useFieldArray } from "react-hook-form";
import { PlusCircle, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import type { Item, StaffMember, Grade, Requisition } from '@/lib/types';
import type { FulfillmentFormValues } from '@/lib/schemas';
import { useInventoryStore, useFulfillmentStore } from '@/lib/store';
// import { Badge } from '@/components/ui/badge'; // Not used in this component directly

const recipientTypes = [
    { value: 'Staff', label: 'Staff Member' },
    { value: 'Grade', label: 'Grade/Class' },
];

export const defaultImpromptuItem = { itemId: "", itemName: "", quantityIssued: 1, _maxIssuable:0, _requested:0, _alreadyIssued:0, _stock:0 };
export const baseDefaultFulfillmentFormValues: FulfillmentFormValues = {
  recipientType: "", recipientId: "", notes: "", items: [{ ...defaultImpromptuItem }], requisitionId: undefined,
};

interface FulfillmentFormProps {
  form: UseFormReturn<FulfillmentFormValues>;
  staffMembers: StaffMember[];
  grades: Grade[];
  linkedRequisition?: Requisition | null;
}

export function FulfillmentForm({
  form,
  staffMembers,
  grades,
  linkedRequisition,
}: FulfillmentFormProps) {
  const { items: inventoryItems, getItemById } = useInventoryStore();
  const { fulfillments: allFulfillments } = useFulfillmentStore();

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  const reqItemsForForm = React.useMemo(() => {
    if (!linkedRequisition) return null;

    const existingFulfillmentsForReq = allFulfillments.filter(f => f.requisitionId === linkedRequisition.id);

    return linkedRequisition.items.map(reqItem => {
        const stockItem = getItemById(reqItem.itemId || '') || inventoryItems.find(inv => inv.name === reqItem.itemName && !reqItem.itemId);
        const availableStock = stockItem ? stockItem.quantity : 0;
        
        const alreadyIssuedForThisItem = existingFulfillmentsForReq
            .filter(f => {
                if (reqItem.itemId) return f.itemId === reqItem.itemId;
                return f.itemName === reqItem.itemName; // Match by name if req item was "new"
            })
            .reduce((sum, f) => sum + f.quantityIssued, 0);
        
        const remainingRequested = Math.max(0, reqItem.quantityRequested - alreadyIssuedForThisItem);
        let quantityToIssueDefault = 0;
        if (remainingRequested > 0 && availableStock > 0) {
             quantityToIssueDefault = Math.min(remainingRequested, availableStock);
        }

        return {
            itemId: stockItem?.id || reqItem.itemId || '', // Prioritize stockItem ID if resolved
            itemName: stockItem?.name || reqItem.itemName,
            quantityIssued: quantityToIssueDefault,
            _maxIssuable: Math.min(availableStock, remainingRequested), // Max that *can* be issued now
            _requested: reqItem.quantityRequested,
            _alreadyIssued: alreadyIssuedForThisItem,
            _stock: availableStock
        };
    }).filter(item => (item.itemId && getItemById(item.itemId)) || (!item.itemId && item.itemName)); // Allow items identified by name (new in req) or existing by ID
  }, [linkedRequisition, allFulfillments, getItemById, inventoryItems]);


  React.useEffect(() => {
    if (linkedRequisition && reqItemsForForm) {
        form.setValue('recipientType', linkedRequisition.requestedBy.type, { shouldValidate: true });
        form.setValue('recipientId', linkedRequisition.requestedBy.id, { shouldValidate: true });
        form.setValue('notes', linkedRequisition.reason || '', { shouldValidate: true }); 
        form.setValue('requisitionId', linkedRequisition.id, { shouldValidate: true });
        
        form.setValue('items', reqItemsForForm.length > 0 ? reqItemsForForm : [{ ...defaultImpromptuItem }], { shouldValidate: true });
    } else if (!linkedRequisition) {
        const currentFormValues = form.getValues();
        if (currentFormValues.requisitionId || !currentFormValues.recipientType) { 
             form.reset(baseDefaultFulfillmentFormValues);
        }
    }
  }, [linkedRequisition, reqItemsForForm, form]);


  const selectedRecipientType = form.watch("recipientType");
  const isLinked = !!linkedRequisition;

  return (
    <div className="space-y-6 py-4 max-h-[70vh] overflow-y-auto pr-2">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
            control={form.control}
            name="recipientType"
            render={({ field }) => (
                <FormItem>
                <FormLabel>Fulfill To (Type) *</FormLabel>
                {isLinked && linkedRequisition ? (
                    <p className="text-sm p-2 h-10 flex items-center rounded-md border border-input bg-muted">
                        {linkedRequisition.requestedBy.type}
                    </p>
                ) : (
                    <Select
                        onValueChange={(value) => {
                            field.onChange(value);
                            form.setValue('recipientId', '', { shouldValidate: true });
                        }}
                        value={field.value ?? ''}
                    >
                        <FormControl>
                        <SelectTrigger>
                            <SelectValue placeholder="Select who is receiving items" />
                        </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                        {recipientTypes.map((type) => (
                            <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                        ))}
                        </SelectContent>
                    </Select>
                )}
                <FormMessage />
                </FormItem>
            )}
            />

            <FormField
            control={form.control}
            name="recipientId"
            render={({ field }) => (
                <FormItem>
                <FormLabel>Specific {isLinked && linkedRequisition ? linkedRequisition.requestedBy.type : (selectedRecipientType || 'Recipient')} *</FormLabel>
                 {isLinked && linkedRequisition ? (
                    <p className="text-sm p-2 h-10 flex items-center rounded-md border border-input bg-muted">
                        {linkedRequisition.requestedBy.name}
                    </p>
                 ) : (
                    <Select
                        onValueChange={field.onChange}
                        value={field.value ?? ''}
                        disabled={!selectedRecipientType} 
                    >
                        <FormControl>
                        <SelectTrigger>
                            <SelectValue placeholder={`Select the ${selectedRecipientType?.toLowerCase() || 'recipient'}`} />
                        </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                            {selectedRecipientType === 'Staff' && staffMembers.filter(s => s && typeof s.id === 'string' && s.id.trim() !== "").map((staff) => (
                                <SelectItem key={staff.id} value={staff.id}>{staff.name} ({staff.role})</SelectItem>
                            ))}
                            {selectedRecipientType === 'Grade' && grades.filter(g => g && typeof g.id === 'string' && g.id.trim() !== "").map((grade) => (
                                <SelectItem key={grade.id} value={grade.id}>{grade.name}</SelectItem>
                            ))}
                            {(!selectedRecipientType || (selectedRecipientType === 'Staff' && staffMembers.filter(s => s && typeof s.id === 'string' && s.id.trim() !== "").length === 0) || (selectedRecipientType === 'Grade' && grades.filter(g => g && typeof g.id === 'string' && g.id.trim() !== "").length === 0)) && (
                                <SelectItem value="NO_OPTIONS_PLACEHOLDER_FULFILLMENT_FORM" disabled>No {selectedRecipientType?.toLowerCase() || 'recipient'}s available</SelectItem>
                            )}
                        </SelectContent>
                    </Select>
                 )}
                <FormMessage />
                </FormItem>
            )}
            />
        </div>

        <FormField
            control={form.control}
            name="notes"
            render={({ field }) => (
            <FormItem>
                <FormLabel>Notes / Reason</FormLabel>
                <FormControl>
                <Textarea
                    placeholder="Add any relevant notes about this fulfillment (optional)"
                    className="resize-y min-h-[80px]"
                    {...field}
                    value={field.value ?? ''}
                    disabled={isLinked && !!linkedRequisition?.reason && linkedRequisition.reason.trim() !== ''} 
                />
                </FormControl>
                <FormMessage />
            </FormItem>
            )}
        />

        <div className="space-y-4">
            <FormLabel className="text-base font-semibold">Items Fulfilled *</FormLabel>
            {form.formState.errors.items?.root && (
                <p className="text-sm font-medium text-destructive">
                    {form.formState.errors.items.root.message}
                </p>
            )}
            {fields.map((field, index) => {
                const currentItemValue = form.watch(`items.${index}.itemId`);
                const currentItemName = form.watch(`items.${index}.itemName`);
                const itemDetails = currentItemValue ? getItemById(currentItemValue) : inventoryItems.find(i => i.name === currentItemName);
                const formItemData = form.watch(`items.${index}`); 

                const maxIssuableForThisInstance = formItemData?._maxIssuable ?? (itemDetails ? itemDetails.quantity : 0);
                const requestedQty = formItemData?._requested ?? 0;
                const alreadyIssuedQty = formItemData?._alreadyIssued ?? 0;
                const stockQty = formItemData?._stock ?? (itemDetails ? itemDetails.quantity : 0);
                const isStockZeroAndNotLinked = stockQty === 0 && !isLinked; // Only disable if impromptu and stock is zero
                const isFullyIssuedForReq = isLinked && requestedQty > 0 && (alreadyIssuedQty >= requestedQty);


            return (
                <div key={field.id} className="flex flex-col gap-3 p-4 border rounded-md bg-muted/30">
                    <FormField
                        control={form.control}
                        name={`items.${index}.itemId`}
                        render={({ field: itemField }) => (
                        <FormItem className="flex-grow">
                            <FormLabel>Item {isLinked ? `(Requested: ${requestedQty}, Issued: ${alreadyIssuedQty}, Stock: ${stockQty})` : `(Stock: ${stockQty})`}</FormLabel>
                             {isLinked ? (
                                <p className="text-sm p-2 h-10 flex items-center rounded-md border border-input bg-muted">
                                    {formItemData?.itemName || 'N/A'}
                                </p>
                             ) : (
                                <Select
                                    onValueChange={(value) => {
                                        const selectedInvItem = getItemById(value);
                                        itemField.onChange(value);
                                        form.setValue(`items.${index}.itemName`, selectedInvItem?.name || '');
                                        form.setValue(`items.${index}._stock`, selectedInvItem?.quantity || 0);
                                        form.setValue(`items.${index}._maxIssuable`, selectedInvItem?.quantity || 0);
                                        form.setValue(`items.${index}.quantityIssued`, Math.min(form.getValues(`items.${index}.quantityIssued`), selectedInvItem?.quantity || 0));
                                    }}
                                    value={itemField.value ?? ''}
                                >
                                <FormControl>
                                    <SelectTrigger>
                                    <SelectValue placeholder="Select an item" />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    {inventoryItems.filter(i => i && typeof i.id === 'string' && i.id.trim() !== "").length > 0 ? inventoryItems.filter(i => i && typeof i.id === 'string' && i.id.trim() !== "").map((item) => (
                                    <SelectItem key={item.id} value={item.id}>
                                        {item.name} ({item.unit}) - Stock: {item.quantity}
                                    </SelectItem>
                                    )) : <SelectItem value="NO_ITEMS_PLACEHOLDER_FULFILLMENT_FORM" disabled>No items in inventory</SelectItem>}
                                </SelectContent>
                                </Select>
                             )}
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name={`items.${index}.quantityIssued`}
                        render={({ field: quantityField }) => (
                            <FormItem className="w-full sm:w-auto">
                                <FormLabel>Quantity to Issue</FormLabel>
                                <FormControl>
                                    <Input
                                        type="number"
                                        min="0" 
                                        max={maxIssuableForThisInstance}
                                        placeholder="Qty"
                                        {...quantityField}
                                        value={quantityField.value} 
                                        onChange={e => {
                                            const val = parseInt(e.target.value, 10);
                                            const limitedVal = Math.min(val, maxIssuableForThisInstance);
                                            quantityField.onChange(isNaN(limitedVal) || limitedVal < 0 ? 0 : limitedVal);
                                        }}
                                        disabled={isStockZeroAndNotLinked || isFullyIssuedForReq} 
                                    />
                                </FormControl>
                                {(isStockZeroAndNotLinked || isFullyIssuedForReq) && (
                                    <FormDescription className="text-destructive">
                                        {isFullyIssuedForReq ? 'Item fully issued for this requisition.' : 'No stock for this item.'}
                                    </FormDescription>
                                )}
                                {stockQty > 0 && !isFullyIssuedForReq && Number(quantityField.value) > maxIssuableForThisInstance && (
                                    <FormDescription className="text-destructive">Max issuable: {maxIssuableForThisInstance}</FormDescription>
                                )}
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                {(!isLinked || fields.length > 1) && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => remove(index)}
                        disabled={fields.length <= 1 && !isLinked} 
                        className="text-destructive hover:bg-destructive/10 shrink-0 self-end"
                        aria-label="Remove item"
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                )}
                </div>
            );
            })}
            {!isLinked && ( 
                <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => append({...defaultImpromptuItem })}
                className="mt-2"
                >
                <PlusCircle className="mr-2 h-4 w-4" />
                Add Another Item
                </Button>
            )}
        </div>
    </div>
  );
}

}]]$></content>
  </change>
  <change>
    <file>src/lib/store/requisition-store.ts</file>
    <description>Corrected `updateRequisitionStatus` to properly set `dateIssued` only when status transitions to 'Issued' or 'Partially Issued' and it wasn't set before. Ensured `approvedBy` and `dateApproved` are set if the requisition is being fulfilled directly from a 'Pending' or 'Approved' (without prior approval details) state. Reset approval details appropriately if status reverts to 'Pending' or 'Rejected' unless it's an amendment.</description>
    <content><![CDATA[
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Requisition, RequisitionItem, RequisitionStatus } from '@/lib/types';
import { generateId } from '@/lib/utils';
import { useInventoryStore } from './inventory-store'; 

const initialMockRequisitions: Requisition[] = [];

interface RequisitionState {
  requisitions: Requisition[];
  lastUpdated: Date;
  addRequisition: (requisitionData: Omit<Requisition, 'id' | 'requisitionNumber' | 'dateRequested' | 'status' | 'isAmended' | 'lastUpdated'>) => Requisition;
  updateRequisitionStatus: (requisitionId: string, status: RequisitionStatus, adminId?: string) => void;
  updateRequisition: (updatedRequisitionData: Omit<Requisition, 'totalAmount' | 'dateRequested' | 'requisitionNumber' | 'isAmended' | 'lastUpdated'> & { id: string }) => void; 
  deleteRequisition: (requisitionId: string) => void;
  deleteMultipleRequisitions: (requisitionIds: string[]) => void; 
  getRequisitionById: (requisitionId: string) => Requisition | undefined;
  getPendingRequisitionsCount: () => number;
  setRequisitions: (requisitions: Requisition[]) => void;
}

const consolidateRequisitionItems = (items: RequisitionItem[]): RequisitionItem[] => {
  const itemMap = new Map<string, RequisitionItem>();

  for (const item of items) {
    const key = item.itemId 
                ? `id-${item.itemId}` 
                : `name-${(item.itemName || '').toLowerCase().trim()}`;

    if (!item.itemName && !item.itemId) continue; 

    if (itemMap.has(key)) {
      const existingItem = itemMap.get(key)!;
      existingItem.quantityRequested += item.quantityRequested;
      
      if (!existingItem.itemId && item.itemId) {
        existingItem.itemId = item.itemId;
        const invItem = useInventoryStore.getState().getItemById(item.itemId);
        if (invItem) {
            existingItem.itemName = invItem.name; 
            existingItem.itemDescription = item.itemDescription || invItem.description || existingItem.itemDescription;
            existingItem.itemUnit = item.itemUnit || invItem.unit || existingItem.itemUnit;
        }
      } else if (existingItem.itemId && item.itemId && existingItem.itemId === item.itemId) {
        const invItem = useInventoryStore.getState().getItemById(item.itemId);
         if (invItem) {
            existingItem.itemName = invItem.name;
            existingItem.itemDescription = item.itemDescription || invItem.description || existingItem.itemDescription;
            existingItem.itemUnit = item.itemUnit || invItem.unit || existingItem.itemUnit;
        }
      }
    } else {
      if (!item.itemId && (!item.itemName || item.itemName.trim() === "")) {
        console.warn("Skipping item with empty name during consolidation.");
        continue;
      }

      let resolvedItemId = item.itemId;
      let resolvedItemName = item.itemName;
      let resolvedDescription = item.itemDescription;
      let resolvedUnit = item.itemUnit;

      if (!resolvedItemId && item.itemName) {
        const invItemByName = useInventoryStore.getState().items.find(
          inv => inv.name.toLowerCase() === item.itemName.toLowerCase().trim()
        );
        if (invItemByName) {
          resolvedItemId = invItemByName.id;
          resolvedItemName = invItemByName.name; 
          resolvedDescription = item.itemDescription || invItemByName.description;
          resolvedUnit = item.itemUnit || invItemByName.unit;
        }
      }
      
      itemMap.set(key, {
        itemId: resolvedItemId,
        itemName: resolvedItemName,
        itemDescription: resolvedDescription,
        itemUnit: resolvedUnit,
        quantityRequested: item.quantityRequested,
        quantityIssued: 0, 
      });
    }
  }
  return Array.from(itemMap.values());
};


export const useRequisitionStore = create(
  persist<RequisitionState>(
    (set, get) => ({
      requisitions: initialMockRequisitions,
      lastUpdated: new Date(0),

      addRequisition: (requisitionData) => {
        const consolidatedItems = consolidateRequisitionItems(requisitionData.items);
        if (consolidatedItems.length === 0) {
            throw new Error("Requisition must contain at least one valid item after consolidation.");
        }

        const newRequisition: Requisition = {
          ...requisitionData,
          id: generateId('req'),
          requisitionNumber: `REQ-${generateId('').split('-')[1]}`, 
          dateRequested: new Date(),
          status: 'Pending',
          items: consolidatedItems,
          isAmended: false,
          lastUpdated: new Date(), 
        };
        set((state) => ({ requisitions: [newRequisition, ...state.requisitions].sort((a,b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime()), lastUpdated: new Date() }));
        return newRequisition;
      },
      
      updateRequisition: (updatedRequisitionData) => {
        const reqToUpdate = get().requisitions.find(r => r.id === updatedRequisitionData.id);
        if (!reqToUpdate) return;
        
        const consolidatedItems = consolidateRequisitionItems(updatedRequisitionData.items);
         if (consolidatedItems.length === 0) {
            throw new Error("Updated requisition must contain at least one valid item after consolidation.");
        }
        
        const wasApproved = reqToUpdate.status === 'Approved';

        const updatedReq: Requisition = {
          ...reqToUpdate, 
          ...updatedRequisitionData, 
          items: consolidatedItems,
          status: 'Pending', 
          dateRequested: new Date(reqToUpdate.dateRequested), 
          dateApproved: undefined, 
          approvedBy: undefined,
          dateIssued: undefined,   
          isAmended: reqToUpdate.isAmended || wasApproved, 
          lastUpdated: new Date(), 
        };

        set((state) => ({
          requisitions: state.requisitions.map((req) =>
            req.id === updatedReq.id ? updatedReq : req 
          ).sort((a,b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime()),
          lastUpdated: new Date()
        }));
      },

      updateRequisitionStatus: (requisitionId, status, adminId) => {
        set((state) => ({
          requisitions: state.requisitions.map((req) => {
            if (req.id === requisitionId) {
              const updatedReq = { ...req, status, lastUpdated: new Date() };
              if (status === 'Approved' && !req.dateApproved) {
                updatedReq.dateApproved = new Date();
                if (adminId) updatedReq.approvedBy = adminId;
              }
              if ((status === 'Issued' || status === 'Partially Issued')) {
                if(!updatedReq.dateApproved) { // If it wasn't approved formally before, mark as approved now
                    updatedReq.dateApproved = new Date();
                    if(adminId && !updatedReq.approvedBy) updatedReq.approvedBy = adminId;
                }
                if (!req.dateIssued) { // Only set dateIssued if it's the first time it's being issued/partially issued
                    updatedReq.dateIssued = new Date();
                }
              }
              if (status === 'Rejected' || (status === 'Pending' && !req.isAmended) ) { 
                // If reverting to Pending from other than Approved (e.g. after edit of Rejected),
                // or if it's a simple rejection, clear approval details.
                // If it's an amendment (isAmended is true), Pending status keeps old approval details for context.
                updatedReq.dateApproved = undefined;
                updatedReq.approvedBy = undefined;
                updatedReq.dateIssued = undefined; // Also clear issued date if rejected or reset to pending from non-amended
              }
              return updatedReq;
            }
            return req;
          }).sort((a,b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime()),
          lastUpdated: new Date()
        }));
      },

      deleteRequisition: (requisitionId) => {
        set((state) => ({
          requisitions: state.requisitions.filter((req) => req.id !== requisitionId),
          lastUpdated: new Date()
        }));
      },

      deleteMultipleRequisitions: (requisitionIds: string[]) => {
        set((state) => ({
          requisitions: state.requisitions.filter((req) => !requisitionIds.includes(req.id)),
          lastUpdated: new Date()
        }));
      },
      
      getRequisitionById: (requisitionId: string): Requisition | undefined => {
        return get().requisitions.find(req => req.id === requisitionId);
      },
      getPendingRequisitionsCount: () => {
        return get().requisitions.filter(req => req.status === 'Pending' || req.status === 'Approved').length;
      },
      setRequisitions: (requisitions) => set({ 
          requisitions: requisitions.map(r => ({
              ...r, 
              dateRequested: new Date(r.dateRequested), 
              lastUpdated: new Date(r.lastUpdated), 
              dateApproved: r.dateApproved ? new Date(r.dateApproved) : undefined, 
              dateIssued: r.dateIssued ? new Date(r.dateIssued): undefined 
          })).sort((a,b) => new Date(b.dateRequested).getTime() - new Date(a.dateRequested).getTime()),
          lastUpdated: new Date() 
      }),
    }),
    {
      name: 'requisition-storage',
      storage: createJSONStorage(() => localStorage),
      serialize: (data) => {
        const { requisitions, lastUpdated, ...restOfState } = data.state;
        const serializedState = {
            ...restOfState,
            requisitions: requisitions.map(req => ({
              ...req,
              dateRequested: req.dateRequested instanceof Date ? req.dateRequested.toISOString() : String(req.dateRequested),
              dateApproved: req.dateApproved instanceof Date ? req.dateApproved.toISOString() : req.dateApproved,
              dateIssued: req.dateIssued instanceof Date ? req.dateIssued.toISOString() : req.dateIssued,
              lastUpdated: req.lastUpdated instanceof Date ? req.lastUpdated.toISOString() : String(req.lastUpdated),
            })),
            lastUpdated: lastUpdated instanceof Date ? lastUpdated.toISOString() : String(lastUpdated),
        };
        return JSON.stringify({ ...data, state: serializedState });
      },
      deserialize: (str) => {
        const data = JSON.parse(str);
        const state = data.state || {};
        return {
          ...data,
          state: {
            ...state,
            requisitions: Array.isArray(state.requisitions) ? state.requisitions.map((req: any) => ({
              ...req,
              dateRequested: new Date(req.dateRequested),
              dateApproved: req.dateApproved ? new Date(req.dateApproved) : undefined,
              dateIssued: req.dateIssued ? new Date(req.dateIssued) : undefined,
              lastUpdated: new Date(req.lastUpdated),
            })) : initialMockRequisitions,
            lastUpdated: state.lastUpdated ? new Date(state.lastUpdated) : new Date(0),
          },
        };
      },
    }
  )
);

```