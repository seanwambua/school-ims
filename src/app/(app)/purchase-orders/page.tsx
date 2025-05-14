
'use client';

import * as React from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { MoreHorizontal, PlusCircle, FileEdit, Trash2, Eye, CheckCircle, XCircle, ShoppingCart, FileDown, ChevronLeft, ChevronRight, Printer, Save, Zap, Search, ListFilter, Settings2 } from "lucide-react";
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
import { usePurchaseOrderStore, useInventoryStore, useUIDialogStore, useSettingsStore } from '@/lib/store';
import type { PurchaseOrder, PurchaseOrderItem, PurchaseOrderStatus, Item as InventoryItemType, AuditLogActionType } from "@/lib/types";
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
  DialogHeader,
  DialogTitle,
  DialogClose,
  DialogFooter,
} from "@/components/ui/dialog";
import { Form, RHFFormProvider } from "@/components/ui/form";
import { ClientOnlyDate } from '@/components/client-only-date';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from "@/components/ui/checkbox";
// import { logAuditEvent, useCurrentUserIdentity } from '@/lib/audit-logger'; // Audit logging disabled
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { purchaseOrderFormSchema, type PurchaseOrderFormValues } from '@/lib/schemas';
import { PurchaseOrderForm } from '@/components/purchase-order-form';
import Link from 'next/link';
import { motion } from "framer-motion";

const ITEMS_PER_PAGE = 10;

const defaultPurchaseOrderFormValues: PurchaseOrderFormValues = {
    supplier: "",
    notes: "",
    items: [{ itemName: "", quantity: 1, description: "", unit: "" }],
};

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

export default function PurchaseOrdersPage() {
    const { toast } = useToast();
    // const currentUser = useCurrentUserIdentity(); // Audit logging disabled
    const { purchaseOrders, updatePurchaseOrderStatus, deletePurchaseOrder, getPurchaseOrderById, deleteMultiplePurchaseOrders, addPurchaseOrder, updatePurchaseOrder, batchUpdatePurchaseOrderStatus } = usePurchaseOrderStore();
    const { items: inventoryItems, updateItem: updateInventoryItem, getItemById: getInventoryItemById, addItem: addInventoryItem, getLowStockItems } = useInventoryStore();
    const { suppliers, units, addSupplier: addSupplierToStore, addUnit: addUnitToStore } = useSettingsStore();
    const {
      isAddPurchaseOrderDialogOpen, openAddPurchaseOrderDialog, closeAddPurchaseOrderDialog,
      isEditPurchaseOrderDialogOpen, editingPurchaseOrderId, openEditPurchaseOrderDialog, closeEditPurchaseOrderDialog,
      isViewPurchaseOrderDialogOpen, viewingPurchaseOrderId, openViewPurchaseOrderDialog, closeViewPurchaseOrderDialog,
    } = useUIDialogStore();

    const [currentPage, setCurrentPage] = React.useState(1);
    const [searchTerm, setSearchTerm] = React.useState('');
    const [statusFilter, setStatusFilter] = React.useState<PurchaseOrderStatus | 'all'>('all');
    const [isClient, setIsClient] = React.useState(false);

    const [isDeletePurchaseOrderAlertDialogOpen, setIsDeletePurchaseOrderAlertDialogOpen] = React.useState(false);
    const [purchaseOrderToDeleteId, setPurchaseOrderToDeleteId] = React.useState<string | null>(null);

    const [selectedPOIds, setSelectedPOIds] = React.useState<string[]>([]);
    const [isBatchDeletePODialogOpen, setIsBatchDeletePODialogOpen] = React.useState(false);

    const [isBatchStatusUpdateDialogOpen, setIsBatchStatusUpdateDialogOpen] = React.useState(false);
    const [batchActionTargetStatus, setBatchActionTargetStatus] = React.useState<PurchaseOrderStatus | null>(null);
    const [batchActionUserMessage, setBatchActionUserMessage] = React.useState("");


    const poToView = viewingPurchaseOrderId ? getPurchaseOrderById(viewingPurchaseOrderId) : null;

    const addPOForm = useForm<PurchaseOrderFormValues>({
        resolver: zodResolver(purchaseOrderFormSchema),
        defaultValues: defaultPurchaseOrderFormValues,
    });

    const editPOForm = useForm<PurchaseOrderFormValues>({
        resolver: zodResolver(purchaseOrderFormSchema),
        defaultValues: defaultPurchaseOrderFormValues,
    });

    React.useEffect(() => {
      setIsClient(true);
      // logAuditEvent({action: 'VIEW_PO_LIST', details: 'User viewed purchase order list page.', userContext: currentUser}); // Audit logging disabled
    }, []); // Audit logging disabled

     React.useEffect(() => {
        if (editingPurchaseOrderId && isEditPurchaseOrderDialogOpen) {
            const poData = getPurchaseOrderById(editingPurchaseOrderId);
            if (poData) {
                editPOForm.reset({
                    supplier: poData.supplier || "",
                    notes: poData.notes || "",
                    items: poData.items.map(item => ({
                        itemId: item.itemId,
                        itemName: item.itemName,
                        quantity: item.quantity,
                        description: item.description || "",
                        unit: item.unit || "",
                    })),
                });
            }
        } else if (!isEditPurchaseOrderDialogOpen) { 
            editPOForm.reset(defaultPurchaseOrderFormValues);
        }
    }, [editingPurchaseOrderId, isEditPurchaseOrderDialogOpen, getPurchaseOrderById, editPOForm]);

    const poAboutToBeDeleted = purchaseOrderToDeleteId ? getPurchaseOrderById(purchaseOrderToDeleteId) : null;

    const filteredPOs = React.useMemo(() => {
        return purchaseOrders.filter(po => {
            const searchTermLower = searchTerm.toLowerCase();
            const matchesSearch = searchTermLower === '' ||
                po.poNumber.toLowerCase().includes(searchTermLower) ||
                (po.supplier && po.supplier.toLowerCase().includes(searchTermLower)) ||
                po.items.some(item => item.itemName.toLowerCase().includes(searchTermLower));

            const matchesStatus = statusFilter === 'all' || po.status === statusFilter;

            return matchesSearch && matchesStatus;
        }).sort((a,b) => new Date(b.dateGenerated).getTime() - new Date(a.dateGenerated).getTime());
    }, [purchaseOrders, searchTerm, statusFilter]);

    const totalPages = Math.ceil(filteredPOs.length / ITEMS_PER_PAGE);
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    const currentPOs = filteredPOs.slice(startIndex, endIndex);

    const handlePreviousPage = () => { setCurrentPage((prev) => Math.max(prev - 1, 1)); setSelectedPOIds([]); };
    const handleNextPage = () => { setCurrentPage((prev) => Math.min(prev + 1, totalPages)); setSelectedPOIds([]); };
    const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => { setSearchTerm(event.target.value); setCurrentPage(1); };
    const handleStatusChange = (value: string) => { setStatusFilter(value as PurchaseOrderStatus | 'all'); setCurrentPage(1); };

    const getStatusBadgeVariant = (status: PurchaseOrderStatus) => {
        switch (status) {
            case 'Draft': return 'secondary';
            case 'Pending Approval': return 'outline';
            case 'Approved': return 'default';
            case 'Ordered': return 'default';
            case 'Received': return 'success';
            case 'Cancelled': return 'destructive';
            default: return 'secondary';
        }
    };

    const handleOpenAddPODialog = () => {
        addPOForm.reset(defaultPurchaseOrderFormValues);
        openAddPurchaseOrderDialog();
    };

    const handleAddPOSubmit = (values: PurchaseOrderFormValues) => {
        const orderItems: PurchaseOrderItem[] = values.items.map(item => ({
            itemId: item.itemId, itemName: item.itemName, quantity: item.quantity, description: item.description, unit: item.unit,
        }));
        try {
            const newPO = addPurchaseOrder({ supplier: values.supplier, notes: values.notes, items: orderItems, createdBy: "staff-current-user-mock" });
            // logAuditEvent({action: 'CREATE_PO', details: `Created PO draft ${newPO.poNumber}`, status: 'success', userContext: currentUser, targetId: newPO.id, newState: values}); // Audit logging disabled
            toast({ title: "Purchase Order Created", description: "The new purchase order has been saved as a draft." });
            closeAddPurchaseOrderDialog();
        } catch (error: any) {
            // logAuditEvent({action: 'CREATE_PO_FAILURE', details: `Failed to create PO: ${error.message}`, status: 'failure', userContext: currentUser, newState: values}); // Audit logging disabled
            toast({ title: "Error", description: "Failed to create purchase order. Please try again.", variant: "destructive" });
        }
    };

    const handleOpenEditPODialog = (poId: string) => {
        const currentPO = getPurchaseOrderById(poId);
        if (currentPO) {
            if (currentPO.status !== 'Draft' && currentPO.status !== 'Pending Approval') {
                 // logAuditEvent({action: 'EDIT_PO_NOT_ALLOWED', details: `Attempted to edit PO ${currentPO.poNumber} with status ${currentPO.status}`, status: 'failure', userContext: currentUser, targetId: poId}); // Audit logging disabled
                 toast({ title: "Cannot Edit", description: `Purchase Order ${currentPO.poNumber} is ${currentPO.status} and cannot be edited.`, variant: "destructive" });
                return;
            }
            openEditPurchaseOrderDialog(poId);
        } else {
            toast({ title: "Error", description: "Purchase Order not found for editing.", variant: "destructive" });
            // logAuditEvent({action: 'UPDATE_PO_FAILURE', details: `Purchase Order not found for edit: ID ${poId}`, status: 'failure', userContext: currentUser}); // Audit logging disabled
        }
    };

    const handleEditPOSubmit = (values: PurchaseOrderFormValues) => {
        if (!editingPurchaseOrderId) {
             toast({ title: "Error", description: "Cannot update PO, original ID not found.", variant: "destructive" });
             // logAuditEvent({action: 'UPDATE_PO_FAILURE', details: `editingPurchaseOrderId not found during submit.`, status: 'failure', userContext: currentUser, newState: values}); // Audit logging disabled
            return;
        }
        const poToEdit = getPurchaseOrderById(editingPurchaseOrderId);
        if(!poToEdit) {
            toast({ title: "Error", description: "Cannot update PO, original data not found.", variant: "destructive" });
            // logAuditEvent({action: 'UPDATE_PO_FAILURE', details: `Original PO data not found for ID: ${editingPurchaseOrderId}`, status: 'failure', userContext: currentUser, targetId: editingPurchaseOrderId, newState: values}); // Audit logging disabled
            return;
        }

        const oldValues = { ...poToEdit };
        const orderItems: PurchaseOrderItem[] = values.items.map(item => ({
            itemId: item.itemId, itemName: item.itemName, quantity: item.quantity, description: item.description, unit: item.unit,
        }));
        try {
            updatePurchaseOrder({ ...poToEdit, supplier: values.supplier, notes: values.notes, items: orderItems, status: poToEdit.status === 'Pending Approval' ? 'Pending Approval' : 'Draft' });
            // logAuditEvent({action: 'UPDATE_PO', details: `Updated PO ${poToEdit.poNumber}`, status: 'success', userContext: currentUser, targetId: editingPurchaseOrderId, previousState: oldValues, newState: values}); // Audit logging disabled
            toast({ title: "Purchase Order Updated", description: `Purchase Order ${poToEdit.poNumber} has been updated.` });
            closeEditPurchaseOrderDialog();
        } catch (error: any) {
             // logAuditEvent({action: 'UPDATE_PO_FAILURE', details: `Failed to update PO ${poToEdit.poNumber}: ${error.message}`, status: 'failure', userContext: currentUser, targetId: editingPurchaseOrderId, previousState: oldValues, newState: values}); // Audit logging disabled
             toast({ title: "Error", description: "Failed to update purchase order. Please try again.", variant: "destructive" });
        }
    };


    const handleSinglePOStatusUpdate = (poId: string, status: PurchaseOrderStatus) => {
        const po = getPurchaseOrderById(poId);
        if (!po) return;
        
        const userMessages: Record<PurchaseOrderStatus, string> = {
            'Approved': `Purchase Order ${po.poNumber} is now Approved.`,
            'Ordered': `Purchase Order ${po.poNumber} marked as Ordered.`,
            'Received': `Items for PO ${po.poNumber} received and stock updated/added.`,
            'Cancelled': `Purchase Order ${po.poNumber} has been Cancelled.`,
            'Draft': `Purchase Order ${po.poNumber} status reverted to Draft.`,
            'Pending Approval': `Purchase Order ${po.poNumber} set to Pending Approval.`
        }
        const toastVariant = status === 'Cancelled' /* || status === 'Rejected' - No Rejected status for PO */ ? "destructive" : "default";

        if (status === 'Received') { 
             po.items.forEach(orderItem => {
                let stockItem = getInventoryItemById(orderItem.itemId || '');
                if (!stockItem && orderItem.itemId) { stockItem = inventoryItems.find(i => i.id === orderItem.itemId); }
                else if (!stockItem) { stockItem = inventoryItems.find(i => i.name.toLowerCase() === orderItem.itemName.toLowerCase()); }

                if (stockItem) {
                    updateInventoryItem(stockItem.id, { quantity: stockItem.quantity + orderItem.quantity });
                } else {
                    const newItemForInventory = { name: orderItem.itemName, description: orderItem.description || "", category: "Default", quantity: orderItem.quantity, unit: orderItem.unit || "Units", reorderPoint: 10, location: "", supplier: po.supplier || "" };
                    const added = addInventoryItem(newItemForInventory);
                    // logAuditEvent({action: 'RECEIVE_PO_ITEM_ADDED', details: `Item "${orderItem.itemName}" (ID: ${added.id}) added to inventory from PO ${po.poNumber}`, status: 'success', userContext: currentUser, targetId: po.id}); // Audit logging disabled
                }
            });
        }
        updatePurchaseOrderStatus(poId, status, "staff-current-user-mock");
        // logAuditEvent({action: `${status.toUpperCase().replace(' ', '_')}_PO` as AuditLogActionType, details: userMessages[status], status: 'success', userContext: currentUser, targetId: poId}); // Audit logging disabled
        toast({title: `PO ${status}`, description: userMessages[status], variant: toastVariant});
    };


    const handleDeleteDraftConfirmation = (poId: string) => { setPurchaseOrderToDeleteId(poId); setIsDeletePurchaseOrderAlertDialogOpen(true); };
    const executeDeleteDraft = () => { if (poAboutToBeDeleted) { const oldPOVal = {...poAboutToBeDeleted}; deletePurchaseOrder(poAboutToBeDeleted.id); 
      // logAuditEvent({action: 'DELETE_PO', details: `Deleted PO draft ${oldPOVal.poNumber}`, status: 'success', userContext: currentUser, targetId: oldPOVal.id, previousState: oldPOVal}); // Audit logging disabled
      toast({title: "Draft Deleted", description: `PO Draft ${oldPOVal.poNumber} has been deleted.`}); setIsDeletePurchaseOrderAlertDialogOpen(false); setPurchaseOrderToDeleteId(null); }};
    
    const executeBatchDeletePO = () => {
        const deletablePOs = selectedPOIds.filter(id => { 
            const po = getPurchaseOrderById(id); 
            return po && (po.status === 'Draft' || po.status === 'Cancelled'); 
        });
        const posToDeleteDetails = deletablePOs.map(id => getPurchaseOrderById(id)).filter(Boolean) as PurchaseOrder[];

        if (deletablePOs.length > 0) { 
            deleteMultiplePurchaseOrders(deletablePOs); 
            // logAuditEvent({action: 'BATCH_DELETE_POS', details: `Deleted ${deletablePOs.length} POs. IDs: ${deletablePOs.join(', ')}`, status: 'success', userContext: currentUser, previousState: posToDeleteDetails.map(p => ({id: p.id, poNumber: p.poNumber}))});  // Audit logging disabled
            toast({ title: `${deletablePOs.length} Purchase Order(s) Deleted`, description: "Selected draft or cancelled POs have been removed."}); 
        } else { 
            // logAuditEvent({action: 'BATCH_DELETE_POS_NO_ACTION', details: `No deletable POs selected. Attempted IDs: ${selectedPOIds.join(', ')}`, status: 'info', userContext: currentUser}); // Audit logging disabled
            toast({ title: "No POs Deleted", description: "Only Draft or Cancelled POs can be batch deleted.", variant: "destructive" }); 
        }
        setIsBatchDeletePODialogOpen(false); 
        setSelectedPOIds([]);
    };

    const handleSelectAllPOs = (checked: boolean | 'indeterminate') => { setSelectedPOIds(checked === true ? currentPOs.map(po => po.id) : []); };
    const handleSelectPO = (poId: string, checked: boolean) => { setSelectedPOIds(checked ? [...selectedPOIds, poId] : selectedPOIds.filter(id => id !== poId)); };
    const handleOpenViewPODialogInternal = (poId: string) => { openViewPurchaseOrderDialog(poId); };

    const isSelectAllPOsIndeterminate = selectedPOIds.length > 0 && selectedPOIds.length < currentPOs.length;
    const isSelectAllPOsChecked = selectedPOIds.length === currentPOs.length && currentPOs.length > 0;
    let selectAllPOsCheckedState: boolean | 'indeterminate' = false;
    if (isClient && currentPOs.length > 0) { if (isSelectAllPOsIndeterminate) selectAllPOsCheckedState = 'indeterminate'; else if (isSelectAllPOsChecked) selectAllPOsCheckedState = true; }

    const handleOpenBatchStatusUpdateDialog = (targetStatus: PurchaseOrderStatus, message: string) => {
        if (selectedPOIds.length === 0) {
            toast({ title: "No POs Selected", description: "Please select purchase orders to update.", variant: "destructive" });
            return;
        }
        setBatchActionTargetStatus(targetStatus);
        setBatchActionUserMessage(message);
        setIsBatchStatusUpdateDialogOpen(true);
    };
    
    const executeBatchStatusUpdate = () => {
        if (!batchActionTargetStatus || selectedPOIds.length === 0) return;
    
        const updatedCount = batchUpdatePurchaseOrderStatus(selectedPOIds, batchActionTargetStatus, "staff-current-user-mock"); 
    
        if (updatedCount > 0) {
            toast({
                title: "Batch Update Successful",
                description: `${updatedCount} purchase order(s) were updated to ${batchActionTargetStatus}. ${selectedPOIds.length - updatedCount > 0 ? `${selectedPOIds.length - updatedCount} PO(s) could not be updated (invalid status or already in target status).` : ''}`,
            });
            // logAuditEvent({action: 'BATCH_UPDATE_PO_STATUS', details: `Batch updated ${updatedCount} POs to ${batchActionTargetStatus}. IDs: ${selectedPOIds.join(', ')}`, status: 'success', userContext: currentUser}); // Audit logging disabled
        } else {
            toast({
                title: "Batch Update No Action",
                description: `No purchase orders were updated to ${batchActionTargetStatus}. They might already be in this status or the transition is not allowed for any selected PO.`,
                variant: "default", 
            });
            // logAuditEvent({action: 'BATCH_UPDATE_PO_STATUS_NO_ACTION', details: `No POs updated in batch to ${batchActionTargetStatus}. IDs: ${selectedPOIds.join(', ')}`, status: 'info', userContext: currentUser}); // Audit logging disabled
        }
        setSelectedPOIds([]);
        setIsBatchStatusUpdateDialogOpen(false);
        setBatchActionTargetStatus(null);
    };


    const handleGenerateDraftPOs = () => {
        const lowStockItemsList = getLowStockItems(); 
        if (!isClient || lowStockItemsList.length === 0) {
            toast({ title: "No Low Stock Items", description: "There are no items currently below their reorder point." });
            // logAuditEvent({action: 'CREATE_PO_AUTO_SKIP', details: 'No low stock items to generate POs for.', status: 'info', userContext: currentUser}); // Audit logging disabled
            return;
        }

        const openPOItemIds = new Set<string>();
        purchaseOrders.forEach(po => {
            if (po.status !== 'Received' && po.status !== 'Cancelled') {
                po.items.forEach(item => {
                    if (item.itemId) openPOItemIds.add(item.itemId);
                });
            }
        });

        const itemsToOrder = lowStockItemsList.filter(item => !openPOItemIds.has(item.id));

        if (itemsToOrder.length === 0) {
            toast({ title: "No Action Needed", description: "Open purchase orders may already exist for all low stock items." });
            // logAuditEvent({action: 'CREATE_PO_AUTO_SKIP', details: 'All low stock items already have open POs.', status: 'info', userContext: currentUser}); // Audit logging disabled
            return;
        }

        const itemsBySupplier: Record<string, InventoryItemType[]> = {};
        itemsToOrder.forEach(item => {
            const supplierKey = item.supplier || 'NO_SUPPLIER_ASSIGNED';
            if (!itemsBySupplier[supplierKey]) {
                itemsBySupplier[supplierKey] = [];
            }
            itemsBySupplier[supplierKey].push(item);
        });

        let poCreatedCount = 0;
        let itemsAddedToPOCount = 0;
        Object.entries(itemsBySupplier).forEach(([supplierNameOrKey, supplierItems]) => {
            const poItems: PurchaseOrderItem[] = supplierItems.map(item => {
                const reorderPt = typeof item.reorderPoint === 'number' ? item.reorderPoint : 0;
                const currentQty = typeof item.quantity === 'number' ? item.quantity : 0;
                const quantityToOrder = Math.max(1, (reorderPt * 2) - currentQty); 
                itemsAddedToPOCount += quantityToOrder;
                return {
                    itemId: item.id,
                    itemName: item.name,
                    quantity: quantityToOrder,
                    description: item.description || "",
                    unit: item.unit,
                };
            });

            if (poItems.length > 0) {
                try {
                    const newPO = addPurchaseOrder({
                        supplier: supplierNameOrKey === 'NO_SUPPLIER_ASSIGNED' ? undefined : supplierNameOrKey,
                        items: poItems,
                        createdBy: "System Generated",
                        notes: "Automatically generated for low stock items.",
                    });
                    // logAuditEvent({action: 'CREATE_PO_AUTO', details: `Auto-generated PO draft ${newPO.poNumber} for ${poItems.length} item(s). Supplier: ${supplierNameOrKey}`, status: 'success', userContext: currentUser, targetId: newPO.id, newState: { items: poItems.map(i => `${i.itemName} (Qty: ${i.quantity})`).join(', ') }}); // Audit logging disabled
                    poCreatedCount++;
                } catch (error: any) {
                    // logAuditEvent({action: 'CREATE_PO_AUTO_FAILURE', details: `Failed to auto-generate PO for supplier ${supplierNameOrKey}: ${error.message}`, status: 'failure', userContext: currentUser, newState: { supplier: supplierNameOrKey }}); // Audit logging disabled
                    toast({ title: "Error Generating PO", description: `Could not create PO for supplier ${supplierNameOrKey}.`, variant: "destructive"});
                }
            }
        });

        if (poCreatedCount > 0) {
            toast({ title: "Draft POs Generated", description: `${poCreatedCount} draft purchase order(s) created, covering ${itemsAddedToPOCount} total item units.` });
        } else if (itemsToOrder.length > 0) { 
             toast({ title: "No New POs Generated", description: "Could not generate new POs. Please check logs or try manually.", variant: "destructive" });
        } else { 
            toast({ title: "No Action Needed", description: "All low stock items are already covered or no items are low." });
        }
    };


    return (
        <motion.div 
          className="flex flex-col gap-6 md:gap-8 w-full"
          variants={pageVariants}
          initial="hidden"
          animate="visible"
        >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <h1 className="text-2xl sm:text-3xl font-bold">Purchase Orders</h1>
                <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                    {selectedPOIds.length > 0 && (
                        <>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" className="w-full sm:w-auto">
                                        <Settings2 className="mr-2 h-4 w-4" /> Batch Actions ({selectedPOIds.length})
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuLabel>Change Status For Selected</DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onSelect={() => handleOpenBatchStatusUpdateDialog('Approved', 'Are you sure you want to approve all selected valid POs?')}>
                                        <CheckCircle className="mr-2 h-4 w-4 text-green-600" /> Approve Selected
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onSelect={() => handleOpenBatchStatusUpdateDialog('Ordered', 'Are you sure you want to mark all selected valid POs as Ordered?')}>
                                        <ShoppingCart className="mr-2 h-4 w-4" /> Mark as Ordered
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onSelect={() => handleOpenBatchStatusUpdateDialog('Cancelled', 'Are you sure you want to cancel all selected valid POs?')} className="text-destructive focus:text-destructive">
                                        <XCircle className="mr-2 h-4 w-4" /> Cancel Selected
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                            <Button variant="destructive" onClick={() => setIsBatchDeletePODialogOpen(true)} className="w-full sm:w-auto">
                                <Trash2 className="mr-2 h-4 w-4" /> Delete ({selectedPOIds.length})
                            </Button>
                        </>
                    )}
                    <Button onClick={handleGenerateDraftPOs} variant="outline" className="w-full sm:w-auto"> <Zap className="mr-2 h-4 w-4" /> Auto-Generate Drafts </Button>
                    <Button onClick={handleOpenAddPODialog} className="w-full sm:w-auto"> <PlusCircle className="mr-2 h-4 w-4" /> Create Purchase Order </Button>
                </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="relative w-full sm:max-w-xs md:max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input 
                        placeholder="Search PO No, Supplier, Item..." 
                        value={searchTerm} 
                        onChange={handleSearchChange} 
                        className="pl-10 w-full"
                    />
                </div>
                 <Select value={statusFilter} onValueChange={handleStatusChange}>
                    <SelectTrigger className="w-full sm:w-[180px]"><ListFilter className="mr-2 h-4 w-4 hidden sm:inline-block" /><SelectValue placeholder="Filter by status" /></SelectTrigger>
                    <SelectContent> <SelectItem value="all">All Statuses</SelectItem> <SelectItem value="Draft">Draft</SelectItem> <SelectItem value="Pending Approval">Pending Approval</SelectItem> <SelectItem value="Approved">Approved</SelectItem> <SelectItem value="Ordered">Ordered</SelectItem> <SelectItem value="Received">Received</SelectItem> <SelectItem value="Cancelled">Cancelled</SelectItem> </SelectContent>
                </Select>
                 <Button variant="outline" className="w-full sm:w-auto"> <FileDown className="mr-2 h-4 w-4" /> Export List </Button>
            </div>

            <Card>
                <CardHeader> <CardTitle>Purchase Order List</CardTitle> <CardDescription>Manage and track all procurement orders.</CardDescription> </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader><TableRow><TableHead padding="checkbox" className="w-[40px] sm:w-auto"><Checkbox checked={selectAllPOsCheckedState} onCheckedChange={(checked) => handleSelectAllPOs(Boolean(checked))} aria-label="Select all purchase orders on this page" disabled={!isClient || currentPOs.length === 0}/></TableHead><TableHead className="w-[50px]">No.</TableHead><TableHead>PO No</TableHead><TableHead>Date</TableHead><TableHead>Supplier</TableHead><TableHead className="hidden md:table-cell">Items</TableHead><TableHead>Units</TableHead><TableHead>Status</TableHead><TableHead className="text-right"><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader>
                            <TableBody>
                                {!isClient && purchaseOrders.length === 0 ? ( 
                                    Array(5).fill(null).map((_, index) => ( <TableRow key={`skeleton-po-${index}`}><TableCell><Skeleton className="h-5 w-5 rounded" /></TableCell><TableCell><Skeleton className="h-5 w-10 rounded" /></TableCell><TableCell><Skeleton className="h-5 w-20 rounded" /></TableCell><TableCell><Skeleton className="h-5 w-24 rounded" /></TableCell><TableCell><Skeleton className="h-5 w-32 rounded" /></TableCell><TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-28 rounded" /></TableCell><TableCell><Skeleton className="h-5 w-16 rounded" /></TableCell><TableCell><Skeleton className="h-6 w-24 rounded-full" /></TableCell><TableCell className="text-right"><Skeleton className="h-8 w-8 rounded" /></TableCell></TableRow> ))
                                ) : currentPOs.length > 0 ? ( currentPOs.map((po, index) => ( <TableRow key={po.id} data-state={selectedPOIds.includes(po.id) ? "selected" : ""}><TableCell padding="checkbox"><Checkbox checked={selectedPOIds.includes(po.id)} onCheckedChange={(checked) => handleSelectPO(po.id, Boolean(checked))} aria-label={`Select purchase order ${po.poNumber}`}/></TableCell><TableCell>{startIndex + index + 1}</TableCell><TableCell className="font-medium">{po.poNumber}</TableCell><TableCell><ClientOnlyDate date={po.dateGenerated} /></TableCell><TableCell>{po.supplier ?? 'N/A'}</TableCell><TableCell className="hidden md:table-cell">{po.items.map(item => `${item.itemName} (${item.quantity})`).join(', ').substring(0,50) + (po.items.map(item => `${item.itemName} (${item.quantity})`).join(', ').length > 50 ? '...' : '')}</TableCell><TableCell>{po.items.map(item => item.unit || 'N/A').join(', ').substring(0,30) + (po.items.map(item => item.unit || 'N/A').join(', ').length > 30 ? '...' : '')}</TableCell><TableCell><Badge variant={getStatusBadgeVariant(po.status)} className="whitespace-nowrap">{po.status}</Badge></TableCell><TableCell className="text-right"><DropdownMenu><DropdownMenuTrigger asChild><Button aria-haspopup="true" size="icon" variant="ghost"><MoreHorizontal className="h-4 w-4" /><span className="sr-only">Toggle menu for PO {po.poNumber}</span></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuLabel>Actions</DropdownMenuLabel><DropdownMenuItem onClick={() => handleOpenViewPODialogInternal(po.id)}><Eye className="mr-2 h-4 w-4" /> View Details</DropdownMenuItem>
                                        {(po.status === 'Draft' || po.status === 'Pending Approval') && ( <DropdownMenuItem onClick={() => handleOpenEditPODialog(po.id)}><FileEdit className="mr-2 h-4 w-4" /> Edit</DropdownMenuItem> )}
                                        {(po.status === 'Draft' || po.status === 'Pending Approval') && ( <DropdownMenuItem onClick={() => handleSinglePOStatusUpdate(po.id, 'Approved')} className="text-green-600 focus:text-green-700 focus:bg-green-100"><CheckCircle className="mr-2 h-4 w-4" /> Approve PO</DropdownMenuItem> )}
                                        {po.status === 'Approved' && ( <DropdownMenuItem onClick={() => handleSinglePOStatusUpdate(po.id, 'Ordered')}><ShoppingCart className="mr-2 h-4 w-4" /> Mark as Ordered</DropdownMenuItem> )}
                                        {po.status === 'Ordered' && ( <DropdownMenuItem onClick={() => handleSinglePOStatusUpdate(po.id, 'Received')}><CheckCircle className="mr-2 h-4 w-4" /> Mark as Received</DropdownMenuItem> )}
                                        {(po.status === 'Draft' || po.status === 'Pending Approval' || po.status === 'Approved' || po.status === 'Ordered') && ( <DropdownMenuItem onClick={() => handleSinglePOStatusUpdate(po.id, 'Cancelled')} className="text-destructive focus:text-destructive focus:bg-destructive/10"><XCircle className="mr-2 h-4 w-4" /> Cancel PO</DropdownMenuItem> )}
                                        {(po.status === 'Draft' || po.status === 'Cancelled') && ( <DropdownMenuItem onSelect={() => handleDeleteDraftConfirmation(po.id)} className="text-destructive focus:text-destructive focus:bg-destructive/10"><Trash2 className="mr-2 h-4 w-4" /> Delete</DropdownMenuItem> )}</DropdownMenuContent></DropdownMenu></TableCell></TableRow> ))
                                ) : ( <TableRow><TableCell colSpan={9} className="h-24 text-center">No purchase orders found matching your criteria.</TableCell></TableRow> )}
                            </TableBody>
                        </Table>
                    </div>
                    {isClient ? (totalPages > 1 && ( <div className="flex flex-col sm:flex-row items-center justify-between space-y-2 sm:space-y-0 pt-4"> <span className="text-sm text-muted-foreground mb-2 sm:mb-0"> Page {currentPage} of {totalPages} </span> <div className="flex space-x-2"> <Button variant="outline" size="sm" onClick={handlePreviousPage} disabled={currentPage === 1}><ChevronLeft className="h-4 w-4 md:mr-1" /><span className="hidden md:inline">Previous</span></Button> <Button variant="outline" size="sm" onClick={handleNextPage} disabled={currentPage === totalPages}><span className="hidden md:inline">Next</span><ChevronRight className="h-4 w-4 md:ml-1" /></Button> </div> </div> ))
                    : ( totalPages > 1 && purchaseOrders.length > 0 && <div className="pt-4 flex flex-col sm:flex-row items-center justify-between space-y-2 sm:space-y-0 min-h-[52px]"> <Skeleton className="h-5 w-20 rounded-md" /> <div className="flex space-x-2"> <Skeleton className="h-9 w-[90px] rounded-md" /> <Skeleton className="h-9 w-[70px] rounded-md" /> </div> </div> )}
                </CardContent>
            </Card>

            <Dialog open={isAddPurchaseOrderDialogOpen} onOpenChange={(isOpen) => isOpen ? openAddPurchaseOrderDialog() : closeAddPurchaseOrderDialog()}>
                <DialogContent className="sm:max-w-3xl">
                    <DialogHeader><DialogTitle>Create New Purchase Order</DialogTitle><DialogDescription>Fill in the details for the new purchase order.</DialogDescription></DialogHeader>
                    <RHFFormProvider {...addPOForm}>
                        <form onSubmit={addPOForm.handleSubmit(handleAddPOSubmit)}>
                            <PurchaseOrderForm form={addPOForm} inventoryItems={inventoryItems} suppliers={suppliers} units={units} addSupplier={addSupplierToStore} addUnit={addUnitToStore} isEditing={false} />
                            <DialogFooter className="pt-6"><DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose><Button type="submit" disabled={addPOForm.formState.isSubmitting}>{addPOForm.formState.isSubmitting ? "Saving..." : "Save as Draft"}</Button></DialogFooter>
                        </form>
                    </RHFFormProvider>
                </DialogContent>
            </Dialog>

            <Dialog open={isEditPurchaseOrderDialogOpen} onOpenChange={(isOpen) => { if (!isOpen) closeEditPurchaseOrderDialog(); }}>
                <DialogContent className="sm:max-w-3xl">
                    <DialogHeader><DialogTitle>Edit Purchase Order {getPurchaseOrderById(editingPurchaseOrderId || "")?.poNumber}</DialogTitle><DialogDescription>Modify the order details. Current status: {getPurchaseOrderById(editingPurchaseOrderId || "")?.status}</DialogDescription></DialogHeader>
                    {editingPurchaseOrderId && getPurchaseOrderById(editingPurchaseOrderId) ? (
                        <RHFFormProvider {...editPOForm}>
                            <form onSubmit={editPOForm.handleSubmit(handleEditPOSubmit)}>
                                <PurchaseOrderForm form={editPOForm} inventoryItems={inventoryItems} suppliers={suppliers} units={units} addSupplier={addSupplierToStore} addUnit={addUnitToStore} isEditing={true}/>
                                <DialogFooter className="pt-6"><DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose><Button type="submit" disabled={editPOForm.formState.isSubmitting}>{editPOForm.formState.isSubmitting ? "Saving..." : <><Save className="mr-2 h-4 w-4" /> Save Changes</>}</Button></DialogFooter>
                            </form>
                        </RHFFormProvider>
                    ) : <div className="py-10 text-center text-muted-foreground">Loading PO details...</div>}
                </DialogContent>
            </Dialog>

            <Dialog open={isViewPurchaseOrderDialogOpen} onOpenChange={(isOpen) => { if (!isOpen) closeViewPurchaseOrderDialog(); }}>
                 <DialogContent className={cn("sm:max-w-3xl po-print-dialog")}> <div className="print-content">
                    <DialogHeader> <DialogTitle>Purchase Order Details: {poToView?.poNumber}</DialogTitle> <DialogDescription> Preview of Purchase Order {poToView?.poNumber}. Generated on <ClientOnlyDate date={poToView?.dateGenerated || new Date()} />. </DialogDescription> </DialogHeader>
                    {poToView ? ( <div className="grid gap-6 py-4 max-h-[70vh] overflow-y-auto pr-4"> <Card> <CardHeader><CardTitle className="text-lg">Supplier Information</CardTitle></CardHeader> <CardContent className="text-sm space-y-1"> <p><span className="font-semibold">Supplier:</span> {poToView.supplier || 'N/A'}</p> </CardContent> </Card> <Card> <CardHeader><CardTitle className="text-lg">Order Items</CardTitle></CardHeader>
                    <CardContent>
                        {poToView.items.length > 0 ? (
                        <div className="overflow-x-auto">
                            <Table> <TableHeader><TableRow><TableHead>Item Name</TableHead><TableHead className="hidden sm:table-cell">Description</TableHead><TableHead className="text-right">Quantity</TableHead><TableHead className="text-right">Unit</TableHead></TableRow></TableHeader> <TableBody> {poToView.items.map((item, index) => ( <TableRow key={`${item.itemName}-${index}`}> <TableCell className="font-medium">{item.itemName}</TableCell> <TableCell className="hidden sm:table-cell text-muted-foreground">{item.description || '-'}</TableCell> <TableCell className="text-right">{item.quantity}</TableCell> <TableCell className="text-right">{item.unit || 'N/A'}</TableCell> </TableRow> ))} </TableBody> </Table>
                        </div>
                        ) : ( <p className="text-muted-foreground text-center">No items in this purchase order.</p> )}
                    </CardContent> </Card> <Card> <CardHeader><CardTitle className="text-lg">Order Summary & Notes</CardTitle></CardHeader> <CardContent className="space-y-2 text-sm"> 
                        <div className="flex justify-between items-center"><span className="font-semibold">Status:</span><Badge variant={getStatusBadgeVariant(poToView.status)}>{poToView.status}</Badge></div> 
                        <div className="flex justify-between"><span className="font-semibold">Generated By:</span><span>{poToView.createdBy}</span></div> {poToView.dateApproved && <div className="flex justify-between"><span className="font-semibold">Approved By:</span><span>{poToView.approvedBy || 'N/A'} on <ClientOnlyDate date={poToView.dateApproved}/></span></div>} {poToView.dateOrdered && <div className="flex justify-between"><span className="font-semibold">Date Ordered:</span><span><ClientOnlyDate date={poToView.dateOrdered}/></span></div>} {poToView.dateReceived && <div className="flex justify-between"><span className="font-semibold">Date Received:</span><span><ClientOnlyDate date={poToView.dateReceived}/></span></div>} {poToView.dateCancelled && <div className="flex justify-between"><span className="font-semibold">Date Cancelled:</span><span><ClientOnlyDate date={poToView.dateCancelled}/></span></div>} <Separator className="my-2"/> <p><span className="font-semibold">Notes:</span> {poToView.notes || 'No notes provided.'}</p> </CardContent> </Card> </div>
                    ) : <div className="py-10 text-center"><p className="text-muted-foreground">Loading purchase order details...</p></div>}
                    <DialogFooter className="pt-4 flex justify-end space-x-2 dialog-footer-print-hidden"> <Button variant="outline" onClick={() => window.print()} className="w-full sm:w-auto"><Printer className="mr-2 h-4 w-4" /> Print PO</Button> <DialogClose asChild><Button type="button" className="w-full sm:w-auto" onClick={closeViewPurchaseOrderDialog}>Close</Button></DialogClose> </DialogFooter>
                </div></DialogContent>
            </Dialog>

            {poAboutToBeDeleted && ( <AlertDialog open={isDeletePurchaseOrderAlertDialogOpen} onOpenChange={(isOpen) => {setIsDeletePurchaseOrderAlertDialogOpen(isOpen); if (!isOpen) setPurchaseOrderToDeleteId(null);}}> <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Are you sure?</AlertDialogTitle><AlertDialogDescription>This action cannot be undone. This will permanently delete PO draft "{poAboutToBeDeleted.poNumber}".</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel onClick={() => {setIsDeletePurchaseOrderAlertDialogOpen(false); setPurchaseOrderToDeleteId(null);}}>Cancel</AlertDialogCancel><AlertDialogAction onClick={executeDeleteDraft} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog> )}
            <AlertDialog open={isBatchDeletePODialogOpen} onOpenChange={setIsBatchDeletePODialogOpen}> <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete Selected Purchase Orders?</AlertDialogTitle><AlertDialogDescription>Are you sure you want to delete {selectedPOIds.length} purchase order(s)? This action cannot be undone. Only Draft or Cancelled POs will be deleted.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={executeBatchDeletePO} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete POs</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
            
            <AlertDialog open={isBatchStatusUpdateDialogOpen} onOpenChange={setIsBatchStatusUpdateDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Confirm Batch Status Update</AlertDialogTitle>
                        <AlertDialogDescription>{batchActionUserMessage}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setIsBatchStatusUpdateDialogOpen(false)}>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={executeBatchStatusUpdate}>Confirm Update</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </motion.div>
    );
}

