 'use client';

import * as React from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MoreHorizontal, PlusCircle, Eye, Printer, FileDown, ChevronLeft, ChevronRight, Trash2, Truck, ListChecks, Zap, Package, CheckCircle, XCircle, FileText, Upload, Lock, Unlock, Settings2, FilePenLine, Save, AlertCircle, HelpCircle } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuGroup,
    DropdownMenuTrigger, // Added DropdownMenuTrigger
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
import type { Fulfillment, FulfillmentType, Item, Requisition, StaffMember, Grade, RequisitionStatus, FulfillmentItem } from "@/lib/types";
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
import { RHFFormProvider } from "@/components/ui/form"; 
import { useToast } from '@/hooks/use-toast';
// import { logAuditEvent, useCurrentUserIdentity } from '@/lib/audit-logger'; // Audit logging disabled
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { fulfillmentFormSchema, type FulfillmentFormValues, requisitionFormSchema, type RequisitionFormValues, fullFulfillmentSchema } from '@/lib/schemas';
import { FulfillmentForm, baseDefaultFulfillmentFormValues } from '@/components/fulfillment-form'; 
import { RequisitionForm, defaultRequisitionFormValues } from '@/components/requisition-form';
import Link from 'next/link';
import { FulfillmentImportDialog } from '@/components/fulfillment-import-dialog';
import { useRouter as useNextRouter } from 'next/navigation';
import { RequisitionSummaryCard } from '@/components/requisition-summary-card';
import { motion as fm } from "framer-motion"; 
import { exportDataToCSV, downloadTextFile, mockEncrypt, mockDecrypt, safeFormatDate, cn } from '@/lib/utils'; 
import { ScrollArea } from '@/components/ui/scroll-area';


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

type ParsedFulfillmentItemForPreview = Partial<Fulfillment> & {
    _originalRow?: any;
    _importErrors?: string[];
    _rowIndex?: number;
    _resolvedItemName?: string; // To display item name if resolved
    _resolvedRecipientName?: string; // To display recipient name
    _resolvedRequisitionNumber?: string; // To display req number
    _insufficientStock?: boolean; // For stock checking if needed
};


export default function FulfillmentPage() {
    const { fulfillments, deleteFulfillment, deleteMultipleFulfillments, addFulfillment: addFulfillmentToStore, getFulfillmentsByRequisitionId, setFulfillments: setFulfillmentsInStore } = useFulfillmentStore();
    const { getItemById, updateItem: updateInventoryItem, items: inventoryItems } = useInventoryStore();
    const { staffMembers, grades } = useSettingsStore();
    const { 
        requisitions, getRequisitionById, updateRequisitionStatus, 
        deleteRequisition, deleteMultipleRequisitions, batchUpdateRequisitionStatus,
        updateRequisition: updateRequisitionInStore, 
    } = useRequisitionStore();
    const router = useNextRouter();
    // const currentUser = useCurrentUserIdentity(); // Audit logging disabled
    const {
        isAddFulfillmentDialogOpen, openAddFulfillmentDialog, closeAddFulfillmentDialog, fulfillingRequisitionId,
        isFulfillmentImportDialogOpen, openFulfillmentImportDialog, closeFulfillmentImportDialog,
        isEditRequisitionDialogOpen, editingRequisitionId, openEditRequisitionDialog, closeEditRequisitionDialog,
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
    
    const [selectedActionableReqIds, setSelectedActionableReqIds] = React.useState<string[]>([]);
    const [isBatchActionReqDialogOpen, setIsBatchActionReqDialogOpen] = React.useState(false);
    const [batchReqActionType, setBatchReqActionType] = React.useState<'approve' | 'reject' | 'delete' | null>(null);


    const [viewingFulfillment, setViewingFulfillment] = React.useState<Fulfillment | null>(null);
    const [isViewFulfillmentDialogOpen, setIsViewFulfillmentDialogOpen] = React.useState(false);

    const [viewingRequisition, setViewingRequisition] = React.useState<Requisition | null>(null);
    const [isViewRequisitionDialogOpen, setIsViewRequisitionDialogOpen] = React.useState(false);

    const [isDeleteRequisitionAlertDialogOpen, setIsDeleteRequisitionAlertDialogOpen] = React.useState(false);
    const [requisitionToDeleteId, setRequisitionToDeleteId] = React.useState<string | null>(null);
    const requisitionAboutToBeDeleted = requisitionToDeleteId ? getRequisitionById(requisitionToDeleteId) : null;

    const encryptedFulfillmentInputRef = React.useRef<HTMLInputElement>(null);
    const [isPreviewEncryptedJsonDialogOpen, setIsPreviewEncryptedJsonDialogOpen] = React.useState(false);
    const [previewEncryptedJsonData, setPreviewEncryptedJsonData] = React.useState<ParsedFulfillmentItemForPreview[]>([]);
    const [isEncryptedImportLoading, setIsEncryptedImportLoading] = React.useState(false);


    const addFulfillmentForm = useForm<FulfillmentFormValues>({
        resolver: zodResolver(fulfillmentFormSchema),
        defaultValues: baseDefaultFulfillmentFormValues, 
    });

    const editRequisitionForm = useForm<RequisitionFormValues>({ 
        resolver: zodResolver(requisitionFormSchema),
        defaultValues: defaultRequisitionFormValues,
    });
    const requisitionToAmend = editingRequisitionId ? getRequisitionById(editingRequisitionId) : null;


    React.useEffect(() => {
        setIsClient(true);
        setIsSummaryLoading(false); 
        // logAuditEvent({action: 'VIEW_FULFILLMENT_LOG', details: 'User viewed fulfillment & actionable requisitions page.', userContext: currentUser}); // Audit logging disabled
    }, []); 

    React.useEffect(() => { 
        if (requisitionToAmend && isEditRequisitionDialogOpen) {
            editRequisitionForm.reset({
                requesterType: requisitionToAmend.requestedBy.type,
                requesterId: requisitionToAmend.requestedBy.id,
                reason: requisitionToAmend.reason || "",
                items: requisitionToAmend.items.map(item => ({
                    itemId: item.itemId,
                    itemName: item.itemName,
                    itemDescription: item.itemDescription || "",
                    itemUnit: item.itemUnit || "",
                    quantityRequested: item.quantityRequested,
                })),
            });
        }
    }, [requisitionToAmend, isEditRequisitionDialogOpen, editRequisitionForm]);


    const linkedRequisitionForDialog = React.useMemo(() => {
      if (!fulfillingRequisitionId) return null;
      return getRequisitionById(fulfillingRequisitionId);
    }, [fulfillingRequisitionId, getRequisitionById]);


    const filteredFulfillments = React.useMemo(() => {
        if (!isClient) return [];
        return fulfillments.filter(fulfillment => {
            const fulfillmentItemName = fulfillment.items.length > 0 ? fulfillment.items[0].itemName : 'N/A';
            const matchesSearch = searchTermFulfillments === '' ||
                fulfillmentItemName.toLowerCase().includes(searchTermFulfillments.toLowerCase()) ||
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
        const totalQty = filteredFulfillments.reduce((sum, f) => sum + f.items.reduce((itemSum, item) => itemSum + item.quantityIssued, 0), 0);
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

    const handlePreviousRequisitionPage = () => { setCurrentRequisitionPage((prev) => Math.max(prev - 1, 1)); setSelectedActionableReqIds([]); };
    const handleNextRequisitionPage = () => { setCurrentRequisitionPage((prev) => Math.min(prev + 1, totalRequisitionPages)); setSelectedActionableReqIds([]); };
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
            toast({ title: "Error", description: "Invalid recipient selected.", variant: "destructive" });
            return;
        }

        const itemsToProcess = values.items.filter(item => item.quantityIssued > 0);

        if (itemsToProcess.length === 0) {
            toast({ title: "No Items to Fulfill", description: "Please specify a quantity greater than 0 for at least one item.", variant: "destructive" });
            return;
        }
        
        const fulfillmentItemsForRecord: FulfillmentItem[] = [];

        for (const fulfilledItem of itemsToProcess) {
            const stockItem = getItemById(fulfilledItem.itemId);
            if (!stockItem || stockItem.quantity < fulfilledItem.quantityIssued) {
                toast({ title: "Insufficient Stock", description: `Not enough stock for "${stockItem?.name || fulfilledItem.itemId}". Available: ${stockItem?.quantity || 0}. Requested: ${fulfilledItem.quantityIssued}`, variant: "destructive" });
                return;
            }
            if(stockItem) {
                fulfillmentItemsForRecord.push({
                    itemId: stockItem.id,
                    itemName: stockItem.name,
                    quantityIssued: fulfilledItem.quantityIssued,
                });
            }
        }

        try {
            const newFulfillment = addFulfillmentToStore({
                items: fulfillmentItemsForRecord,
                issuedTo: { id: issuedTo.id, name: issuedTo.name, type: values.recipientType as 'Staff' | 'Grade' },
                issuedBy: "staff-current-user-mock", 
                type: values.requisitionId ? 'Requisition' : 'Impromptu',
                requisitionId: values.requisitionId, notes: values.notes,
            });

            // Update inventory for each fulfilled item
            fulfillmentItemsForRecord.forEach(item => {
                const stockItem = getItemById(item.itemId);
                if (stockItem) {
                    updateInventoryItem(stockItem.id, { quantity: stockItem.quantity - item.quantityIssued });
                }
            });
            
            if (values.requisitionId) {
                const requisition = getRequisitionById(values.requisitionId);
                if (requisition) {
                    const allFulfillmentsForThisReq = getFulfillmentsByRequisitionId(values.requisitionId);
                    let allItemsInReqFullyFulfilled = true;
                    let atLeastOneItemInReqHasSomeFulfillment = false;

                    for (const reqItem of requisition.items) {
                        const totalIssuedForThisReqItem = allFulfillmentsForThisReq
                            .flatMap(ful => Array.isArray(ful.items) ? ful.items : []) 
                            .filter(fi => {
                                if (reqItem.itemId) return fi.itemId === reqItem.itemId;
                                return fi.itemName === reqItem.itemName; 
                            })
                            .reduce((sum, fi) => sum + fi.quantityIssued, 0);
                        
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
                        }
                    } else if (atLeastOneItemInReqHasSomeFulfillment) {
                        if (requisition.status !== 'Partially Issued') {
                            updateRequisitionStatus(values.requisitionId, 'Partially Issued');
                        }
                    }
                }
            }
            toast({ title: "Items Fulfilled", description: "The fulfillment has been recorded and stock updated." });
            closeAddFulfillmentDialog();
        } catch (error: any) {
            toast({ title: "Error", description: "Failed to record fulfillment. Please try again.", variant: "destructive" });
        }
    };


    const executeBatchDeleteFulfillment = () => {
        const fulfillmentsToDeleteDetails = selectedFulfillmentIds.map(id => fulfillments.find(f => f.id === id)).filter(Boolean) as Fulfillment[];
        deleteMultipleFulfillments(selectedFulfillmentIds);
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
        const allFulfillmentsForExport = useFulfillmentStore.getState().fulfillments;
        if (allFulfillmentsForExport.length === 0) {
          toast({ title: "No Data", description: "There are no fulfillment records to export.", variant: "destructive" });
          return;
        }
        const dataToExport = allFulfillmentsForExport.flatMap(f => {
            if (!f.items || !Array.isArray(f.items)) { 
                console.warn(`Fulfillment record ${f.id} has missing or invalid items array.`);
                return [];
            }
            return f.items.map(item => ({
                'Fulfillment ID': f.id || '',
                'Date Issued': safeFormatDate(f.dateIssued),
                'Item Name': item.itemName || '',
                'Quantity Issued': item.quantityIssued,
                'Issued To Name': f.issuedTo?.name || '',
                'Issued To Type': f.issuedTo?.type || '',
                'Issued By': f.issuedBy || '',
                'Fulfillment Type': f.type || '',
                'Requisition No.': f.requisitionId ? getRequisitionById(f.requisitionId)?.requisitionNumber || 'N/A' : 'N/A',
                'Notes': f.notes || '',
                'Last Updated': safeFormatDate(f.lastUpdated),
            }))
        });
    
        const now = new Date();
        const dateString = now.toISOString().split('T')[0];
        const timeString = now.toTimeString().split(' ')[0].replace(/:/g, '-');
        const filename = `fulfillments_export_${dateString}_${timeString}.csv`;
    
        exportDataToCSV(dataToExport, filename);
        // logAuditEvent({action: 'EXPORT_FULFILLMENTS_CSV', details: `Exported ${allFulfillmentsForExport.length} fulfillment records. Filename: ${filename}`, status: 'success', userContext: currentUser}); // Audit logging disabled
        toast({ title: "Fulfillments Exported", description: "Fulfillment data has been exported to CSV."});
      };

    const handleExportEncryptedFulfillments = () => {
        const allFulfillments = useFulfillmentStore.getState().fulfillments;
        if (allFulfillments.length === 0) {
            toast({ title: "No Data", description: "There is no fulfillment data to encrypt and export.", variant: "destructive" });
            return;
        }
        try {
            const jsonString = JSON.stringify(allFulfillments, null, 2);
            const encryptedString = mockEncrypt(jsonString);

            const now = new Date();
            const dateString = now.toISOString().split('T')[0];
            const timeString = now.toTimeString().split(' ')[0].replace(/:/g, '-');
            const filename = `fulfillments_encrypted_${dateString}_${timeString}.json.enc`;

            downloadTextFile(encryptedString, filename, 'application/octet-stream');
            toast({ title: "Encrypted Fulfillments Exported", description: "Encrypted fulfillment data has been exported." });
        } catch (error) {
            console.error("Error during encrypted export:", error);
            toast({ title: "Encryption Error", description: "Could not encrypt and export data.", variant: "destructive" });
        }
    };
    
    const handleImportEncryptedFulfillmentsTrigger = () => {
        if (encryptedFulfillmentInputRef.current) {
            encryptedFulfillmentInputRef.current.click();
        }
    };

    const handleEncryptedFulfillmentFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) {
            toast({ title: "No File Selected", description: "Please select an encrypted fulfillment file (.json.enc).", variant: "destructive" });
            return;
        }
        if (!file.name.endsWith('.json.enc')) {
            toast({ title: "Invalid File Type", description: "Please upload a .json.enc file for encrypted fulfillments.", variant: "destructive" });
            if (event.target) event.target.value = ''; 
            return;
        }
        setIsEncryptedImportLoading(true);
        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const encryptedContent = e.target?.result as string;
                if (!encryptedContent) throw new Error("Could not read encrypted file content.");
                
                const decryptedJson = mockDecrypt(encryptedContent);
                const importedRawFulfillments = JSON.parse(decryptedJson) as any[];

                if (!Array.isArray(importedRawFulfillments)) {
                    throw new Error("Decrypted data is not in the expected array format.");
                }
                
                const dataForPreview: ParsedFulfillmentItemForPreview[] = importedRawFulfillments.map((rawFulfill, index) => {
                    const validationResult = fullFulfillmentSchema.safeParse(rawFulfill);
                    let importErrors: string[] = [];
                    let validatedFulfillment: Partial<Fulfillment> = {};

                    if (!validationResult.success) {
                        validationResult.error.errors.forEach(err => importErrors.push(`${err.path.join('.') || 'Fulfillment'}: ${err.message}`));
                        // Try to use raw data for preview even if validation fails for some fields
                        validatedFulfillment = rawFulfill; 
                    } else {
                        validatedFulfillment = validationResult.data;
                    }
                    
                    // Attempt to resolve names for preview
                    let resolvedItemName = 'N/A';
                    if (validatedFulfillment.items && validatedFulfillment.items.length > 0) {
                         const firstItem = validatedFulfillment.items[0];
                         const invItem = getItemById(firstItem.itemId);
                         resolvedItemName = invItem?.name || firstItem.itemName || 'Unknown Item';
                    }

                    let resolvedRecipientName = 'N/A';
                     if (validatedFulfillment.issuedTo) {
                        const recipient = validatedFulfillment.issuedTo.type === 'Staff'
                            ? staffMembers.find(s => s.id === validatedFulfillment.issuedTo?.id)
                            : grades.find(g => g.id === validatedFulfillment.issuedTo?.id);
                        resolvedRecipientName = recipient?.name || validatedFulfillment.issuedTo.name || 'Unknown Recipient';
                    }

                    let resolvedRequisitionNumber = 'N/A';
                    if (validatedFulfillment.requisitionId) {
                        const req = getRequisitionById(validatedFulfillment.requisitionId);
                        resolvedRequisitionNumber = req?.requisitionNumber || validatedFulfillment.requisitionId;
                    }


                    return {
                        ...validatedFulfillment,
                        _originalRow: rawFulfill,
                        _importErrors: importErrors,
                        _rowIndex: index,
                        _resolvedItemName: resolvedItemName,
                        _resolvedRecipientName: resolvedRecipientName,
                        _resolvedRequisitionNumber: resolvedRequisitionNumber,
                    };
                });
                setPreviewEncryptedJsonData(dataForPreview);
                setIsPreviewEncryptedJsonDialogOpen(true);

            } catch (error: any) {
                console.error("Error importing encrypted fulfillments:", error);
                toast({ title: "Import Error", description: `Failed to import encrypted fulfillments: ${error.message || "Unknown error"}`, variant: "destructive" });
            } finally {
                setIsEncryptedImportLoading(false);
                if (event.target) event.target.value = ''; 
            }
        };
        reader.readAsText(file);
    };

    const handleConfirmEncryptedJsonImport = () => {
        if (previewEncryptedJsonData.length === 0) {
            toast({ title: "No Data to Import", variant: "destructive" });
            return;
        }
        setIsEncryptedImportLoading(true);
        const validFulfillmentsToImport: Fulfillment[] = [];
        let errorCount = 0;

        previewEncryptedJsonData.forEach(previewItem => {
            if (previewItem._importErrors && previewItem._importErrors.length > 0) {
                errorCount++;
                return;
            }
            // Re-validate with fullFulfillmentSchema to be absolutely sure
            const finalValidation = fullFulfillmentSchema.safeParse(previewItem);
            if (finalValidation.success) {
                const fulfillment = finalValidation.data;
                 // Ensure dates are Date objects
                 const robustFulfillment: Fulfillment = {
                    ...fulfillment,
                    dateIssued: new Date(fulfillment.dateIssued),
                    lastUpdated: fulfillment.lastUpdated ? new Date(fulfillment.lastUpdated) : new Date(),
                 };
                validFulfillmentsToImport.push(robustFulfillment);
            } else {
                errorCount++;
                // Optionally, update previewItem._importErrors again here if needed
            }
        });

        if (validFulfillmentsToImport.length > 0) {
            // Here you decide if you append or replace. Current store `setFulfillments` replaces.
            // To append, you would get current fulfillments and concat.
            // For an "import/restore" scenario, replacing might be intended.
            // For merging, you'd need more complex logic (e.g., checking IDs).
            // Assuming replace for now as per original setFulfillmentsInStore
            setFulfillmentsInStore(validFulfillmentsToImport); 
            toast({ title: "Encrypted Fulfillments Imported", description: `${validFulfillmentsToImport.length} fulfillment record(s) imported successfully.` });
        }
        
        if (errorCount > 0) {
            toast({ title: "Import Errors", description: `${errorCount} record(s) had errors during final validation and were not imported.`, variant: "destructive" });
        }

        setIsEncryptedImportLoading(false);
        setIsPreviewEncryptedJsonDialogOpen(false);
        setPreviewEncryptedJsonData([]);
    };
    

     // Batch Actions for Actionable Requisitions
    const handleSelectAllActionableRequisitions = (checked: boolean | 'indeterminate') => {
        setSelectedActionableReqIds(checked === true ? currentActionableRequisitions.map(req => req.id) : []);
    };
    const handleSelectActionableRequisition = (reqId: string, checked: boolean) => {
        setSelectedActionableReqIds(checked ? [...selectedActionableReqIds, reqId] : selectedActionableReqIds.filter(id => id !== reqId));
    };
    const isSelectAllActionableReqsIndeterminate = selectedActionableReqIds.length > 0 && selectedActionableReqIds.length < currentActionableRequisitions.length;
    const isSelectAllActionableReqsChecked = currentActionableRequisitions.length > 0 && selectedActionableReqIds.length === currentActionableRequisitions.length;
    let selectAllActionableReqsCheckedState: boolean | 'indeterminate' = false;
    if (isClient && currentActionableRequisitions.length > 0) {
        if (isSelectAllActionableReqsIndeterminate) selectAllActionableReqsCheckedState = 'indeterminate';
        else if (isSelectAllActionableReqsChecked) selectAllActionableReqsCheckedState = true;
    }
    
    const handleOpenBatchActionReqDialog = (action: 'approve' | 'reject' | 'delete') => {
        if (selectedActionableReqIds.length === 0) {
            toast({title: "No Requisitions Selected", description: "Please select requisitions to perform a batch action.", variant: "destructive"});
            return;
        }
        setBatchReqActionType(action);
        setIsBatchActionReqDialogOpen(true);
    };
    const executeBatchRequisitionAction = () => {
        if (!batchReqActionType || selectedActionableReqIds.length === 0) return;

        let successCount = 0;
        if (batchReqActionType === 'approve') {
            successCount = batchUpdateRequisitionStatus(selectedActionableReqIds, 'Approved', 'staff-admin-mock');
        } else if (batchReqActionType === 'reject') {
            successCount = batchUpdateRequisitionStatus(selectedActionableReqIds, 'Rejected');
        } else if (batchReqActionType === 'delete') {
             const reqsToDeleteDetails = selectedActionableReqIds.map(id => getRequisitionById(id)).filter(Boolean) as Requisition[];
            deleteMultipleRequisitions(selectedActionableReqIds);
             // logAuditEvent({action: 'BATCH_DELETE_REQUISITIONS', details: `Deleted ${selectedActionableReqIds.length} requisitions. IDs: ${selectedActionableReqIds.join(', ')}`, status: 'success', userContext: currentUser, previousState: reqsToDeleteDetails.map(r => ({id: r.id, requisitionNumber: r.requisitionNumber }))}); // Audit logging disabled
            successCount = selectedActionableReqIds.length; // Assuming deleteMultiple always "succeeds" for the count
        }
        
        if (successCount > 0) {
            toast({title: `Batch ${batchReqActionType} Successful`, description: `${successCount} requisition(s) processed.`});
        } else {
             toast({title: `Batch ${batchReqActionType} No Action`, description: "No requisitions were updated. They might already be in the target status or the action is not allowed.", variant: "default"});
        }
        setSelectedActionableReqIds([]);
        setIsBatchActionReqDialogOpen(false);
        setBatchReqActionType(null);
    };

    const handleOpenAmendDialog = (reqId: string) => {
        const reqToAmend = getRequisitionById(reqId);
        if (reqToAmend && (reqToAmend.status === 'Approved' || reqToAmend.status === 'Pending' || reqToAmend.status === 'Rejected')) {
            openEditRequisitionDialog(reqId);
        } else {
            toast({title: "Cannot Amend", description: `Requisition ${reqToAmend?.requisitionNumber} is ${reqToAmend?.status} and cannot be amended.`, variant: "destructive"});
        }
    };
    const handleAmendRequisitionSubmit = (values: RequisitionFormValues) => {
        if (!editingRequisitionId || !requisitionToAmend) return;
         const oldValues = { ...requisitionToAmend };
         const requestedBy = values.requesterType === 'Staff'
            ? staffMembers.find(s => s.id === values.requesterId)
            : grades.find(g => g.id === values.requesterId);

        if (!requestedBy) {
            toast({ title: "Error", description: "Invalid requester selected.", variant: "destructive" });
            return;
        }

        try {
            updateRequisitionInStore({
                id: editingRequisitionId, 
                requestedBy: { id: requestedBy.id, name: requestedBy.name, type: values.requesterType as 'Staff' | 'Grade' },
                items: values.items, 
                reason: values.reason,
            });
            // logAuditEvent({action: 'AMEND_REQUISITION', details: `Amended requisition ${oldValues.requisitionNumber}`, status: 'success', userContext: currentUser, targetId: editingRequisitionId, previousState: oldValues, newState: values}); // Audit logging disabled
            toast({ title: "Requisition Amended", description: `Requisition ${oldValues.requisitionNumber} has been amended and reset to Pending.` });
            closeEditRequisitionDialog();
        } catch (error: any) {
            toast({ title: "Error Amending Requisition", description: error.message || "Failed to amend requisition.", variant: "destructive" });
        }
    };



    return (
        <RHFFormProvider {...addFulfillmentForm}>
            <fm.div 
            className="flex flex-col gap-6 md:gap-8 text-pretty lg:text-center w-full"
            variants={pageVariants}
            initial="hidden"
            animate="visible"
            >
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <h1 className="text-2xl sm:text-3xl font-bold">Fulfillment Center</h1>
                    <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                         <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" className="w-full sm:w-auto">
                                    <Upload className="mr-2 h-4 w-4" /> Import Fulfillments
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Import Fulfillments Via</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onSelect={openFulfillmentImportDialog}>
                                    <Unlock className="mr-2 h-4 w-4" /> Decrypted (CSV)
                                </DropdownMenuItem>
                                <DropdownMenuItem onSelect={handleImportEncryptedFulfillmentsTrigger}>
                                    <Lock className="mr-2 h-4 w-4" /> Encrypted (JSON)
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" className="w-full sm:w-auto">
                                    <FileDown className="mr-2 h-4 w-4" /> Export Options
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Export Fulfillments As</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onSelect={handleExportFulfillments}>
                                    <Unlock className="mr-2 h-4 w-4" /> Decrypted (CSV)
                                </DropdownMenuItem>
                                <DropdownMenuItem onSelect={handleExportEncryptedFulfillments}>
                                    <Lock className="mr-2 h-4 w-4" /> Encrypted (JSON)
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                        <Button onClick={() => handleOpenDialogAndSetReqId()} className="w-full sm:w-auto"> <PlusCircle className="mr-2 h-4 w-4" /> New Impromptu Fulfillment </Button>
                    </div>
                </div>
                {/* Hidden file input for encrypted JSON import */}
                <input 
                    type="file" 
                    ref={encryptedFulfillmentInputRef} 
                    onChange={handleEncryptedFulfillmentFileSelected} 
                    style={{ display: 'none' }} 
                    accept=".json.enc" 
                />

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
                            <p className="text-xs text-muted-foreground">Total fulfillment records</p>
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
                            {selectedActionableReqIds.length > 0 && (
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="outline" className="w-full sm:w-auto"><Settings2 className="mr-2 h-4 w-4" /> Batch Actions ({selectedActionableReqIds.length})</Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuLabel>Requisition Batch Actions</DropdownMenuLabel>
                                        <DropdownMenuItem onSelect={() => handleOpenBatchActionReqDialog('approve')} className="text-green-600 focus:text-green-700"><CheckCircle className="mr-2 h-4 w-4" /> Approve Selected</DropdownMenuItem>
                                        <DropdownMenuItem onSelect={() => handleOpenBatchActionReqDialog('reject')} className="text-orange-600 focus:text-orange-700"><XCircle className="mr-2 h-4 w-4" /> Reject Selected</DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem onSelect={() => handleOpenBatchActionReqDialog('delete')} className="text-destructive focus:text-destructive"><Trash2 className="mr-2 h-4 w-4" /> Delete Selected</DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            )}
                        </div>
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                  <TableRow>
                                    <TableHead padding="checkbox" className="w-[40px] sm:w-auto">
                                      <Checkbox checked={selectAllActionableReqsCheckedState} onCheckedChange={handleSelectAllActionableRequisitions} aria-label="Select all actionable requisitions on this page" disabled={!isClient || currentActionableRequisitions.length === 0}/>
                                    </TableHead>
                                    <TableHead className="w-[50px]">No.</TableHead><TableHead>Req No</TableHead><TableHead>Date</TableHead><TableHead>Requested By</TableHead><TableHead className="hidden md:table-cell">Items</TableHead><TableHead>Status</TableHead><TableHead className="text-right"><span className="sr-only">Actions</span></TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {!isClient ? (
                                        Array(REQUISITIONS_PER_PAGE).fill(null).map((_, index) => (
                                            <TableRow key={`skeleton-action-req-${index}`}><TableCell><Skeleton className="h-5 w-5 rounded" /></TableCell><TableCell><Skeleton className="h-5 w-10 rounded" /></TableCell><TableCell><Skeleton className="h-5 w-20 rounded" /></TableCell><TableCell><Skeleton className="h-5 w-24 rounded" /></TableCell><TableCell><Skeleton className="h-5 w-32 rounded" /></TableCell><TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-28 rounded" /></TableCell><TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell><TableCell className="text-right"><Skeleton className="h-8 w-8 rounded" ></Skeleton></TableCell></TableRow>
                                        ))
                                    ) : currentActionableRequisitions.length > 0 ? (
                                        currentActionableRequisitions.map((req, index) => (
                                            <TableRow key={req.id} data-state={selectedActionableReqIds.includes(req.id) ? "selected" : ""}>
                                                <TableCell padding="checkbox"><Checkbox checked={selectedActionableReqIds.includes(req.id)} onCheckedChange={(checked) => handleSelectActionableRequisition(req.id, Boolean(checked))} aria-label={`Select requisition ${req.requisitionNumber}`}/></TableCell>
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
                                                            <DropdownMenuLabel>Actions for {req.requisitionNumber}</DropdownMenuLabel>
                                                            <DropdownMenuItem onClick={() => handleOpenRequisitionViewDialog(req.id)}><Eye className="mr-2 h-4 w-4" /> View Details</DropdownMenuItem>
                                                            {req.status === 'Pending' && (
                                                                <><DropdownMenuSeparator /><DropdownMenuItem onClick={() => handleApproveRequisition(req.id)} className="text-green-600 focus:text-green-700 focus:bg-green-100"><CheckCircle className="mr-2 h-4 w-4" /> Approve</DropdownMenuItem><DropdownMenuItem onClick={() => handleRejectRequisition(req.id)} className="text-destructive focus:text-destructive focus:bg-destructive/10"><XCircle className="mr-2 h-4 w-4" /> Reject</DropdownMenuItem></>
                                                            )}
                                                             {(req.status === 'Approved' || req.status === 'Pending' || req.status === 'Rejected') && (
                                                                <DropdownMenuItem onClick={() => handleOpenAmendDialog(req.id)}><FilePenLine className="mr-2 h-4 w-4" /> {req.status === 'Approved' ? 'Amend' : 'Edit'} Requisition</DropdownMenuItem>
                                                            )}
                                                            {(req.status === 'Approved' || req.status === 'Partially Issued') && (<DropdownMenuItem onClick={() => handleOpenDialogAndSetReqId(req.id)}><Truck className="mr-2 h-4 w-4" /> Fulfill Items</DropdownMenuItem>)}
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem onSelect={() => handleDeleteRequisitionConfirmation(req.id)} className="text-destructive focus:text-destructive focus:bg-destructive/10"><Trash2 className="mr-2 h-4 w-4" /> Delete Requisition</DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    ) : (
                                        <TableRow><TableCell colSpan={8} className="h-24 text-center">No requisitions currently needing action.</TableCell></TableRow>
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
                    {selectedFulfillmentIds.length > 0 && ( <Button variant="destructive" onClick={() => setIsBatchDeleteFulfillmentDialogOpen(true)} className="w-full sm:w-auto"> <Trash2 className="mr-2 h-4 w-4" /> Delete ({selectedFulfillmentIds.length}) </Button> )}
                </div>

                <Card>
                    <CardHeader><CardTitle>Fulfillment History</CardTitle><CardDescription>Record of all items fulfilled from inventory.</CardDescription></CardHeader>
                    <CardContent>
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader><TableRow><TableHead className="w-[40px] sm:w-auto"><Checkbox checked={selectAllFulfillmentsCheckedState} onCheckedChange={handleSelectAllFulfillments} aria-label="Select all fulfillment records on this page" disabled={!isClient || currentFulfillmentRecords.length === 0}/></TableHead><TableHead className="w-[50px]">No.</TableHead><TableHead>Date</TableHead><TableHead>Items Fulfilled</TableHead><TableHead>Fulfilled To</TableHead><TableHead>Type</TableHead><TableHead className="hidden md:table-cell">Req No.</TableHead><TableHead className="hidden lg:table-cell">Notes</TableHead><TableHead className="text-right"><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader>
                                <TableBody>
                                    {!isClient ? ( Array(FULFILLMENTS_PER_PAGE).fill(null).map((_, index) => ( <TableRow key={`skeleton-fulfillment-${index}`}><TableCell><Skeleton className="h-5 w-5 rounded" /></TableCell><TableCell><Skeleton className="h-5 w-10 rounded" ></Skeleton></TableCell><TableCell><Skeleton className="h-5 w-24 rounded" /></TableCell><TableCell><Skeleton className="h-5 w-32 rounded" /></TableCell><TableCell><Skeleton className="h-5 w-28 rounded" /></TableCell><TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell><TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-16 rounded" /></TableCell><TableCell className="hidden lg:table-cell"><Skeleton className="h-5 w-36 rounded" /></TableCell><TableCell className="text-right"><Skeleton className="h-8 w-8 rounded" /></TableCell></TableRow> ))
                                    ) : currentFulfillmentRecords.length > 0 ? ( currentFulfillmentRecords.map((fulfillment, index) => ( <TableRow key={fulfillment.id} data-state={isClient && selectedFulfillmentIds.includes(fulfillment.id) ? "selected" : ""}><TableCell><Checkbox checked={selectedFulfillmentIds.includes(fulfillment.id)} onCheckedChange={(checked) => handleSelectFulfillment(fulfillment.id, Boolean(checked))} aria-label={`Select fulfillment record for ${fulfillment.items.map(i => i.itemName).join(', ')}`}/></TableCell><TableCell>{fulfillmentStartIndex + index + 1}</TableCell><TableCell><ClientOnlyDate date={fulfillment.dateIssued} /></TableCell><TableCell className="font-medium truncate max-w-sm">{fulfillment.items.map(i => `${i.itemName} (${i.quantityIssued})`).join(', ')}</TableCell><TableCell>{fulfillment.issuedTo.name} ({fulfillment.issuedTo.type})</TableCell><TableCell><Badge variant={fulfillment.type === 'Requisition' ? 'secondary' : 'outline'} className="whitespace-nowrap">{fulfillment.type}</Badge></TableCell><TableCell className="hidden md:table-cell">{fulfillment.requisitionId ? getRequisitionById(fulfillment.requisitionId)?.requisitionNumber || 'N/A' : 'N/A'}</TableCell><TableCell className="hidden lg:table-cell truncate max-w-xs">{fulfillment.notes ?? '-'}</TableCell><TableCell className="text-right"><DropdownMenu><DropdownMenuTrigger asChild><Button aria-haspopup="true" size="icon" variant="ghost"><MoreHorizontal className="h-4 w-4" /><span className="sr-only">Toggle menu</span></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuLabel>Actions</DropdownMenuLabel><DropdownMenuItem onClick={() => handleOpenViewFulfillmentDialog(fulfillment.id)}><Eye className="mr-2 h-4 w-4" /> View Details</DropdownMenuItem><DropdownMenuItem><Printer className="mr-2 h-4 w-4" /> Print Slip</DropdownMenuItem><DropdownMenuItem onSelect={() => { setSelectedFulfillmentIds([fulfillment.id]); setIsBatchDeleteFulfillmentDialogOpen(true); }} className="text-destructive focus:text-destructive focus:bg-destructive/10"><Trash2 className="mr-2 h-4 w-4" /> Delete Record</DropdownMenuItem></DropdownMenuContent></DropdownMenu></TableCell></TableRow> ))
                                    ) : ( <TableRow><TableCell colSpan={9} className="h-24 text-center">No fulfillment records found matching your criteria.</TableCell></TableRow> )}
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
                        <RHFFormProvider {...addFulfillmentForm}>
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
                        </RHFFormProvider>
                    </DialogContent>
                </Dialog>

                <Dialog open={isEditRequisitionDialogOpen} onOpenChange={(isOpen) => { if (!isOpen) closeEditRequisitionDialog(); }}>
                    <DialogContent className="sm:max-w-3xl">
                        <DialogHeader>
                            <DialogTitle>
                                {requisitionToAmend?.status === 'Approved' ? `Amend Requisition ${requisitionToAmend?.requisitionNumber}` : `Edit Requisition ${requisitionToAmend?.requisitionNumber}`}
                            </DialogTitle>
                            <DialogDescription>
                                {requisitionToAmend?.status === 'Approved' ? 'Update details for this approved requisition. It will be reset to "Pending" for re-approval.' : 'Modify the details for this requisition.'}
                            </DialogDescription>
                        </DialogHeader>
                        {requisitionToAmend ? (
                            <RHFFormProvider {...editRequisitionForm}>
                                <form onSubmit={editRequisitionForm.handleSubmit(handleAmendRequisitionSubmit)}>
                                    <RequisitionForm
                                        form={editRequisitionForm}
                                        inventoryItems={inventoryItems}
                                        staffMembers={staffMembers}
                                        grades={grades}
                                        isEditing={true}
                                        editingRequisition={requisitionToAmend}
                                    />
                                    <DialogFooter className="pt-6">
                                        <DialogClose asChild>
                                            <Button type="button" variant="outline">Cancel</Button>
                                        </DialogClose>
                                        <Button type="submit" disabled={editRequisitionForm.formState.isSubmitting}>
                                            {editRequisitionForm.formState.isSubmitting ? "Saving..." : <><Save className="mr-2 h-4 w-4" /> 
                                                {requisitionToAmend?.status === 'Approved' ? 'Amend & Re-submit' : 'Save Changes'}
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

                <Dialog open={isViewFulfillmentDialogOpen} onOpenChange={setIsViewFulfillmentDialogOpen}>
                    <DialogContent className="sm:max-w-lg">
                        <DialogHeader>
                            <DialogTitle>Fulfillment Details</DialogTitle>
                            {viewingFulfillment && (
                                <DialogDescription>
                                    Record for fulfillment ID {viewingFulfillment.id} on <ClientOnlyDate date={viewingFulfillment.dateIssued} />.
                                </DialogDescription>
                            )}
                        </DialogHeader>
                        {viewingFulfillment ? (
                            <div className="grid gap-3 py-4 text-sm max-h-[60vh] overflow-y-auto">
                                <p><span className="font-semibold">Fulfilled To:</span> {viewingFulfillment.issuedTo.name} ({viewingFulfillment.issuedTo.type})</p>
                                <p><span className="font-semibold">Fulfilled By:</span> {viewingFulfillment.issuedBy}</p>
                                <div className="flex items-center"><span className="font-semibold mr-1">Type:</span> <Badge variant={viewingFulfillment.type === 'Requisition' ? 'secondary' : 'outline'}>{viewingFulfillment.type}</Badge></div>
                                {viewingFulfillment.requisitionId && <p><span className="font-semibold">Requisition No:</span> {getRequisitionById(viewingFulfillment.requisitionId)?.requisitionNumber || viewingFulfillment.requisitionId}</p>}
                                {viewingFulfillment.notes && <p><span className="font-semibold">Notes:</span> {viewingFulfillment.notes}</p>}
                                <h4 className="font-semibold text-md mt-2">Items Fulfilled:</h4>
                                {viewingFulfillment.items.length > 0 ? (
                                    <ul className="list-disc list-inside space-y-1 pl-4">
                                        {viewingFulfillment.items.map((item, idx) => ( 
                                            <li key={item.itemId || `view-fulfill-item-${idx}`}>{item.itemName} - Quantity: {item.quantityIssued}</li>
                                        ))}
                                    </ul>
                                ) : <p className="text-muted-foreground">No items in this fulfillment record.</p>}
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
                                                    <TableHead className="text-right">Issued</TableHead>
                                                    <TableHead className="text-right">Remaining</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {viewingRequisition.items.map((item, idx) => {
                                                    const relevantFulfillments = fulfillments.filter(ful => ful.requisitionId === viewingRequisition?.id);
                                                    const totalIssuedForItem = relevantFulfillments
                                                        .flatMap(ful => Array.isArray(ful.items) ? ful.items : []) 
                                                        .filter(fi => { 
                                                            if (item.itemId) return fi.itemId === item.itemId;
                                                            return fi.itemName === item.itemName;
                                                        })
                                                        .reduce((sum, fi) => sum + fi.quantityIssued, 0);
                                                    const quantityRemaining = item.quantityRequested - totalIssuedForItem;

                                                    return (
                                                        <TableRow key={item.itemId || `new-${idx}`}>
                                                            <TableCell>{item.itemName} {item.itemId ? '' : <Badge variant="outline">New</Badge>}</TableCell>
                                                            <TableCell className="text-muted-foreground">{item.itemDescription || '-'}</TableCell>
                                                            <TableCell>{item.itemUnit || '-'}</TableCell>
                                                            <TableCell className="text-right">{item.quantityRequested}</TableCell>
                                                            <TableCell className="text-right">{totalIssuedForItem}</TableCell>
                                                            <TableCell className="text-right">{quantityRemaining < 0 ? 0 : quantityRemaining}</TableCell>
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

                <AlertDialog open={isBatchActionReqDialogOpen} onOpenChange={(isOpen) => {
                    if (!isOpen) setBatchReqActionType(null);
                    setIsBatchActionReqDialogOpen(isOpen);
                }}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Confirm Batch Requisition Action</AlertDialogTitle>
                            <AlertDialogDescription>
                                Are you sure you want to {batchReqActionType || 'perform this action on'} {selectedActionableReqIds.length} requisition(s)? 
                                {batchReqActionType === 'delete' && " This action cannot be undone."}
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                             <AlertDialogCancel onClick={() => { setIsBatchActionReqDialogOpen(false); setBatchReqActionType(null); }}>Cancel</AlertDialogCancel>
                            <AlertDialogAction 
                                onClick={executeBatchRequisitionAction} 
                                className={batchReqActionType === 'delete' ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : ""}
                                disabled={!batchReqActionType}
                            >
                                {batchReqActionType ? `Confirm ${batchReqActionType.charAt(0).toUpperCase() + batchReqActionType.slice(1)}` : 'Confirm'}
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>


                <FulfillmentImportDialog
                    isOpen={isFulfillmentImportDialogOpen}
                    onClose={closeFulfillmentImportDialog}
                />

                <Dialog open={isPreviewEncryptedJsonDialogOpen} onOpenChange={setIsPreviewEncryptedJsonDialogOpen}>
                    <DialogContent className="sm:max-w-4xl max-h-[85vh] flex flex-col">
                        <DialogHeader>
                            <DialogTitle>Preview Encrypted Fulfillment Import</DialogTitle>
                            <DialogDescription>
                                Review the decrypted fulfillment data. Rows with errors will be skipped.
                            </DialogDescription>
                        </DialogHeader>
                        {isEncryptedImportLoading && <div className="flex justify-center items-center py-10 flex-grow"><HelpCircle className="animate-spin h-8 w-8 text-primary mr-2" /> <p>Processing...</p></div>}
                        {!isEncryptedImportLoading && previewEncryptedJsonData.length > 0 && (
                            <ScrollArea className="flex-grow border rounded-md my-4">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Item</TableHead>
                                            <TableHead className="text-center">Qty Issued</TableHead>
                                            <TableHead>Issued To</TableHead>
                                            <TableHead>Type</TableHead>
                                            <TableHead>Req. No.</TableHead>
                                            <TableHead>Date</TableHead>
                                            <TableHead>Status</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {previewEncryptedJsonData.map((item, index) => (
                                            <TableRow key={item.id || `preview-enc-${index}`} className={cn(item._importErrors && item._importErrors.length > 0 && 'bg-destructive/10')}>
                                                <TableCell className="truncate max-w-[150px] text-xs">{item._resolvedItemName || item.items?.[0]?.itemName || 'N/A'}</TableCell>
                                                <TableCell className="text-center text-xs">{item.items?.[0]?.quantityIssued || 'N/A'}</TableCell>
                                                <TableCell className="truncate max-w-[150px] text-xs">{item._resolvedRecipientName || item.issuedTo?.name || 'N/A'} ({item.issuedTo?.type || 'N/A'})</TableCell>
                                                <TableCell className="text-xs">{item.type || 'N/A'}</TableCell>
                                                <TableCell className="text-xs">{item._resolvedRequisitionNumber || 'N/A'}</TableCell>
                                                <TableCell className="text-xs">{item.dateIssued ? new Date(item.dateIssued).toLocaleDateString() : 'N/A'}</TableCell>
                                                <TableCell>
                                                    {item._importErrors && item._importErrors.length > 0 ? (
                                                        <Badge variant="destructive" className="text-xs"><AlertCircle className="inline h-3 w-3 mr-1"/>Error</Badge>
                                                    ) : (
                                                        <Badge variant="default" className="text-xs bg-green-600 hover:bg-green-700 text-white"><CheckCircle className="inline h-3 w-3 mr-1"/>Ready</Badge>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </ScrollArea>
                        )}
                         {!isEncryptedImportLoading && previewEncryptedJsonData.some(item => item._importErrors && item._importErrors.length > 0) && (
                            <ScrollArea className="mt-2 p-2 border rounded-md max-h-24 bg-muted/30 dark:bg-muted/10">
                                <p className="text-sm font-semibold text-destructive mb-1">Error Details:</p>
                                {previewEncryptedJsonData.filter(item => item._importErrors && item._importErrors.length > 0).slice(0, 5).map((item) => (
                                    <div key={`err-enc-${item.id || item._rowIndex}`} className="text-xs mb-0.5 text-destructive">
                                        <span className="font-medium">Row { (item._rowIndex ?? 0) + 1 }</span> ({item.items?.[0]?.itemName || 'Unknown Item'}): {item._importErrors?.join(', ')}
                                    </div>
                                ))}
                                {previewEncryptedJsonData.filter(item => item._importErrors && item._importErrors.length > 0).length > 5 && (
                                    <p className="text-xs text-muted-foreground mt-1">...and more errors not shown.</p>
                                )}
                            </ScrollArea>
                        )}
                        {!isEncryptedImportLoading && previewEncryptedJsonData.length === 0 && (
                            <p className="py-10 text-center text-muted-foreground">No valid data to preview from the encrypted file.</p>
                        )}
                        <DialogFooter className="pt-4">
                            <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
                            <Button onClick={handleConfirmEncryptedJsonImport} disabled={isEncryptedImportLoading || previewEncryptedJsonData.length === 0 || previewEncryptedJsonData.every(item => item._importErrors && item._importErrors.length > 0)}>
                                {isEncryptedImportLoading ? 'Importing...' : `Confirm Import (${previewEncryptedJsonData.filter(item => !item._importErrors || item._importErrors.length === 0).length} valid)`}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>


            </fm.div>
        </RHFFormProvider>
    );
}

    


      












