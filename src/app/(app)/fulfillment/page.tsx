
'use client';

import * as React from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MoreHorizontal, PlusCircle, Eye, Printer, FileDown, ChevronLeft, ChevronRight, Trash2, Truck, ListChecks, Zap, Package } from "lucide-react"; // Added Package icon
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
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
import type { Fulfillment, FulfillmentType, Item, Requisition, StaffMember, Grade } from "@/lib/types";
import { ClientOnlyDate } from '@/components/client-only-date'; 
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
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
import { logAuditEvent } from '@/lib/audit-logger';
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { fulfillmentFormSchema, type FulfillmentFormValues } from '@/lib/schemas';
import { FulfillmentForm } from '@/components/fulfillment-form';
import Link from 'next/link';


const ITEMS_PER_PAGE = 10;

export default function FulfillmentPage() {
    const { fulfillments, deleteFulfillment, deleteMultipleFulfillments, addFulfillment: addFulfillmentToStore } = useFulfillmentStore(); 
    const { getItemById, updateItem: updateInventoryItem } = useInventoryStore();
    const { staffMembers, grades } = useSettingsStore();
    const { getRequisitionById, updateRequisitionStatus } = useRequisitionStore();
    const { 
        isAddFulfillmentDialogOpen, openAddFulfillmentDialog, closeAddFulfillmentDialog, fulfillingRequisitionId 
    } = useUIDialogStore();
    
    const { toast } = useToast();
    const [currentPage, setCurrentPage] = React.useState(1);
    const [searchTerm, setSearchTerm] = React.useState('');
    const [typeFilter, setTypeFilter] = React.useState<FulfillmentType | 'all'>('all');
    const [isClient, setIsClient] = React.useState(false);

    const [selectedFulfillmentIds, setSelectedFulfillmentIds] = React.useState<string[]>([]);
    const [isBatchDeleteFulfillmentDialogOpen, setIsBatchDeleteFulfillmentDialogOpen] = React.useState(false);
    
    const [viewingFulfillment, setViewingFulfillment] = React.useState<Fulfillment | null>(null);
    const [isViewFulfillmentDialogOpen, setIsViewFulfillmentDialogOpen] = React.useState(false);


    const addFulfillmentForm = useForm<FulfillmentFormValues>({
        resolver: zodResolver(fulfillmentFormSchema),
        defaultValues: {
          recipientType: "", recipientId: "", notes: "", items: [{ itemId: "", quantityIssued: 1 }], requisitionId: undefined,
        },
    });

    React.useEffect(() => { setIsClient(true); logAuditEvent('VIEW_FULFILLMENT_LOG', 'User viewed fulfillment log page.'); }, []);
    
    const linkedRequisitionForDialog = fulfillingRequisitionId ? getRequisitionById(fulfillingRequisitionId) : null;

    const filteredFulfillments = React.useMemo(() => {
        return fulfillments.filter(fulfillment => {
            const matchesSearch = searchTerm === '' ||
                fulfillment.itemName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                fulfillment.issuedTo.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (fulfillment.requisitionId && getRequisitionById(fulfillment.requisitionId)?.requisitionNumber.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (fulfillment.notes && fulfillment.notes.toLowerCase().includes(searchTerm.toLowerCase()));
            const matchesType = typeFilter === 'all' || fulfillment.type === typeFilter;
            return matchesSearch && matchesType;
        }).sort((a,b) => new Date(b.dateIssued).getTime() - new Date(a.dateIssued).getTime()); 
    }, [fulfillments, searchTerm, typeFilter, getRequisitionById]);

    const fulfillmentMetrics = React.useMemo(() => {
        if (!isClient) return { totalFulfillments: 0, requisitionFulfillments: 0, impromptuFulfillments: 0, totalQuantityIssued: 0 };
        const reqCount = filteredFulfillments.filter(f => f.type === 'Requisition').length;
        const impCount = filteredFulfillments.filter(f => f.type === 'Impromptu').length;
        const totalQty = filteredFulfillments.reduce((sum, f) => sum + f.quantityIssued, 0);
        return {
            totalFulfillments: filteredFulfillments.length,
            requisitionFulfillments: reqCount,
            impromptuFulfillments: impCount,
            totalQuantityIssued: totalQty,
        };
    }, [isClient, filteredFulfillments]);


    const totalPages = Math.ceil(filteredFulfillments.length / ITEMS_PER_PAGE);
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    const currentFulfillments = filteredFulfillments.slice(startIndex, endIndex);

    const handlePreviousPage = () => { setCurrentPage((prev) => Math.max(prev - 1, 1)); setSelectedFulfillmentIds([]); };
    const handleNextPage = () => { setCurrentPage((prev) => Math.min(prev + 1, totalPages)); setSelectedFulfillmentIds([]); };
    const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => { setSearchTerm(event.target.value); setCurrentPage(1); };
    const handleTypeChange = (value: string) => { setTypeFilter(value as FulfillmentType | 'all'); setCurrentPage(1); };
    
    const handleOpenAddFulfillmentDialog = (requisitionId?: string) => {
        openAddFulfillmentDialog(requisitionId); 
    };


    const handleAddFulfillmentSubmit = (values: FulfillmentFormValues) => {
        const issuedTo = values.recipientType === 'Staff'
            ? staffMembers.find(s => s.id === values.recipientId)
            : grades.find(g => g.id === values.recipientId);

        if (!issuedTo) {
            logAuditEvent('CREATE_FULFILLMENT_FAILURE', `Invalid recipient: Type - ${values.recipientType}, ID - ${values.recipientId}`, 'failure', undefined, undefined, undefined, values);
            toast({ title: "Error", description: "Invalid recipient selected.", variant: "destructive" });
            return;
        }

        for (const fulfilledItem of values.items) {
            const stockItem = getItemById(fulfilledItem.itemId);
            if (!stockItem || stockItem.quantity < fulfilledItem.quantityIssued) {
                logAuditEvent('CREATE_FULFILLMENT_FAILURE', `Insufficient stock for item ID ${fulfilledItem.itemId}. Required: ${fulfilledItem.quantityIssued}, Available: ${stockItem?.quantity || 0}`, 'failure', undefined, fulfilledItem.itemId, undefined, values);
                toast({ title: "Insufficient Stock", description: `Not enough stock for "${stockItem?.name || fulfilledItem.itemId}". Available: ${stockItem?.quantity || 0}. Quantity requested: ${fulfilledItem.quantityIssued}`, variant: "destructive" });
                return;
            }
        }

        try {
            const fulfilledItemsDetails: any[] = [];
            values.items.forEach(fulfilledItem => {
                 const stockItem = getItemById(fulfilledItem.itemId); 
                 if (stockItem) {
                    const newFulfillment = addFulfillmentToStore({
                        itemId: fulfilledItem.itemId, itemName: stockItem.name, quantityIssued: fulfilledItem.quantityIssued,
                        issuedTo: { id: issuedTo.id, name: issuedTo.name, type: values.recipientType as 'Staff' | 'Grade' },
                        issuedBy: "staff-current-user-mock", type: values.requisitionId ? 'Requisition' : 'Impromptu',
                        requisitionId: values.requisitionId, notes: values.notes,
                    });
                    fulfilledItemsDetails.push({itemId: newFulfillment.itemId, itemName: newFulfillment.itemName, quantity: newFulfillment.quantityIssued});
                    updateInventoryItem(stockItem.id, { quantity: stockItem.quantity - fulfilledItem.quantityIssued });
                 }
            });

            if (values.requisitionId) {
                const requisition = getRequisitionById(values.requisitionId);
                if (requisition) {
                    // Check if all items in the original requisition are now fulfilled
                    // by summing up all fulfillment records for this requisition
                    const allFulfillmentsForReq = fulfillments.filter(f => f.requisitionId === values.requisitionId);
                    
                    // Add newly created fulfillments to this list for accurate check
                    const newlyFulfilledMap = new Map<string, number>();
                    values.items.forEach(item => {
                        newlyFulfilledMap.set(item.itemId, (newlyFulfilledMap.get(item.itemId) || 0) + item.quantityIssued);
                    });

                    const isFullyIssued = requisition.items.every(reqItem => {
                        const totalIssuedForThisItem = allFulfillmentsForReq
                            .filter(f => f.itemId === reqItem.itemId)
                            .reduce((sum, f) => sum + f.quantityIssued, 0)
                            + (newlyFulfilledMap.get(reqItem.itemId) || 0);
                        return totalIssuedForThisItem >= reqItem.quantityRequested;
                    });

                    const isPartiallyIssued = requisition.items.some(reqItem => {
                         const totalIssuedForThisItem = allFulfillmentsForReq
                            .filter(f => f.itemId === reqItem.itemId)
                            .reduce((sum, f) => sum + f.quantityIssued, 0)
                            + (newlyFulfilledMap.get(reqItem.itemId) || 0);
                        return totalIssuedForThisItem > 0 && totalIssuedForThisItem < reqItem.quantityRequested;
                    });

                    if (isFullyIssued) updateRequisitionStatus(values.requisitionId, 'Issued');
                    else if (isPartiallyIssued || values.items.length > 0) updateRequisitionStatus(values.requisitionId, 'Partially Issued');
                }
            }
            logAuditEvent(values.requisitionId ? 'PROCESS_REQUISITION_FULFILLMENT' : 'CREATE_IMPROMPTU_FULFILLMENT', `Items fulfilled to ${issuedTo.name}. Items: ${JSON.stringify(fulfilledItemsDetails)}`, 'success', undefined, values.requisitionId, undefined, values);
            toast({ title: "Items Fulfilled", description: "The fulfillment has been recorded and stock updated." });
            closeAddFulfillmentDialog();
            addFulfillmentForm.reset();
        } catch (error: any) {
            logAuditEvent(values.requisitionId ? 'PROCESS_REQUISITION_FULFILLMENT_FAILURE' : 'CREATE_IMPROMPTU_FULFILLMENT_FAILURE', `Failed to record fulfillment: ${error.message}`, 'failure', undefined, values.requisitionId, undefined, values);
            toast({ title: "Error", description: "Failed to record fulfillment. Please try again.", variant: "destructive" });
        }
    };

    const executeBatchDeleteFulfillment = () => {
        deleteMultipleFulfillments(selectedFulfillmentIds);
        logAuditEvent('BATCH_DELETE_FULFILLMENTS', `Deleted ${selectedFulfillmentIds.length} fulfillment records.`, 'success', undefined, selectedFulfillmentIds.join(', '));
        toast({ title: `${selectedFulfillmentIds.length} Fulfillment Record(s) Deleted`, description: "Selected fulfillment records have been removed." });
        setIsBatchDeleteFulfillmentDialogOpen(false); setSelectedFulfillmentIds([]);
    };
    const handleSelectAllFulfillments = (checked: boolean) => { setSelectedFulfillmentIds(checked ? currentFulfillments.map(f => f.id) : []); };
    const handleSelectFulfillment = (fulfillmentId: string, checked: boolean) => { setSelectedFulfillmentIds(checked ? [...selectedFulfillmentIds, fulfillmentId] : selectedFulfillmentIds.filter(id => id !== fulfillmentId)); };
    const handleOpenViewDialog = (fulfillmentId: string) => { const fulfillment = fulfillments.find(f => f.id === fulfillmentId); if(fulfillment){ setViewingFulfillment(fulfillment); setIsViewFulfillmentDialogOpen(true); }};

    const isSelectAllFulfillmentsIndeterminate = selectedFulfillmentIds.length > 0 && selectedFulfillmentIds.length < currentFulfillments.length;
    const isSelectAllFulfillmentsChecked = selectedFulfillmentIds.length === currentFulfillments.length && currentFulfillments.length > 0;
    let selectAllFulfillmentsCheckedState: boolean | 'indeterminate' = false;
    if (isClient){ if (isSelectAllFulfillmentsIndeterminate) selectAllFulfillmentsCheckedState = 'indeterminate'; else if (isSelectAllFulfillmentsChecked) selectAllFulfillmentsCheckedState = true; }

    return (
        <div className="flex flex-col gap-6 md:gap-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <h1 className="text-2xl sm:text-3xl font-bold">Inventory Fulfillment Log</h1>
                <div className="flex gap-2 w-full sm:w-auto">
                    {selectedFulfillmentIds.length > 0 && ( <Button variant="destructive" onClick={() => setIsBatchDeleteFulfillmentDialogOpen(true)} className="w-full sm:w-auto"> <Trash2 className="mr-2 h-4 w-4" /> Delete ({selectedFulfillmentIds.length}) </Button> )}
                    <Button onClick={() => handleOpenAddFulfillmentDialog()} className="w-full sm:w-auto"> <PlusCircle className="mr-2 h-4 w-4" /> New Impromptu Fulfillment </Button>
                </div>
            </div>

            {/* Metrics Cards */}
             <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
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
                        <CardTitle className="text-sm font-medium">Total Quantity Issued</CardTitle>
                        <Package className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent className="pt-2">
                        <div className="text-2xl font-bold">
                            {isClient ? fulfillmentMetrics.totalQuantityIssued : <Skeleton className="h-8 w-12 inline-block" />}
                        </div>
                        <p className="text-xs text-muted-foreground">Sum of all item units issued</p>
                    </CardContent>
                </Card>
            </div>


            <div className="flex flex-col sm:flex-row items-center gap-4">
                <Input placeholder="Search by Item, Fulfilled To, Req No, Notes..." value={searchTerm} onChange={handleSearchChange} className="w-full sm:max-w-xs md:max-w-sm" />
                 <Select value={typeFilter} onValueChange={handleTypeChange}>
                    <SelectTrigger className="w-full sm:w-[180px]"><SelectValue placeholder="Filter by type" /></SelectTrigger>
                    <SelectContent> <SelectItem value="all">All Types</SelectItem> <SelectItem value="Requisition">Requisition</SelectItem> <SelectItem value="Impromptu">Impromptu</SelectItem> </SelectContent>
                </Select>
                 <Button variant="outline" className="w-full sm:w-auto"> <FileDown className="mr-2 h-4 w-4" /> Export Log </Button>
            </div>

            <Card>
                <CardHeader><CardTitle>Fulfillment History</CardTitle><CardDescription>Record of all items fulfilled from inventory.</CardDescription></CardHeader>
                <CardContent>
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader><TableRow>
                                <TableHead padding="checkbox" className="w-[40px] sm:w-auto"><Checkbox checked={selectAllFulfillmentsCheckedState} onCheckedChange={(checked) => handleSelectAllFulfillments(Boolean(checked))} aria-label="Select all fulfillment records on this page" disabled={!isClient || currentFulfillments.length === 0}/></TableHead>
                                <TableHead>Date</TableHead><TableHead>Item Name</TableHead><TableHead className="text-right">Qty</TableHead><TableHead>Fulfilled To</TableHead><TableHead>Type</TableHead><TableHead className="hidden md:table-cell">Req No.</TableHead><TableHead className="hidden lg:table-cell">Notes</TableHead><TableHead className="text-right"><span className="sr-only">Actions</span></TableHead>
                            </TableRow></TableHeader>
                            <TableBody>
                                {!isClient && fulfillments.length > 0 && currentFulfillments.length === 0 ? ( Array(5).fill(null).map((_, index) => ( <TableRow key={`skeleton-fulfillment-${index}`}> <TableCell><Skeleton className="h-5 w-5 rounded" /></TableCell> <TableCell><Skeleton className="h-5 w-24 rounded" /></TableCell> <TableCell><Skeleton className="h-5 w-32 rounded" /></TableCell> <TableCell className="text-right"><Skeleton className="h-5 w-10 rounded ml-auto" /></TableCell> <TableCell><Skeleton className="h-5 w-28 rounded" /></TableCell> <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell> <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-16 rounded" /></TableCell> <TableCell className="hidden lg:table-cell"><Skeleton className="h-5 w-36 rounded" /></TableCell> <TableCell className="text-right"><Skeleton className="h-8 w-8 rounded" /></TableCell> </TableRow> ))
                                ) : currentFulfillments.length > 0 ? ( currentFulfillments.map((fulfillment) => ( <TableRow key={fulfillment.id} data-state={selectedFulfillmentIds.includes(fulfillment.id) ? "selected" : ""}>
                                    <TableCell padding="checkbox"><Checkbox checked={selectedFulfillmentIds.includes(fulfillment.id)} onCheckedChange={(checked) => handleSelectFulfillment(fulfillment.id, Boolean(checked))} aria-label={`Select fulfillment record for ${fulfillment.itemName}`}/></TableCell>
                                    <TableCell><ClientOnlyDate date={fulfillment.dateIssued} /></TableCell><TableCell className="font-medium">{fulfillment.itemName}</TableCell><TableCell className="text-right">{fulfillment.quantityIssued}</TableCell><TableCell>{fulfillment.issuedTo.name} ({fulfillment.issuedTo.type})</TableCell>
                                    <TableCell><Badge variant={fulfillment.type === 'Requisition' ? 'secondary' : 'outline'} className="whitespace-nowrap">{fulfillment.type}</Badge></TableCell>
                                    <TableCell className="hidden md:table-cell">{fulfillment.requisitionId ? getRequisitionById(fulfillment.requisitionId)?.requisitionNumber || 'N/A' : 'N/A'}</TableCell><TableCell className="hidden lg:table-cell truncate max-w-xs">{fulfillment.notes ?? '-'}</TableCell>
                                    <TableCell className="text-right"> <DropdownMenu> <DropdownMenuTrigger asChild><Button aria-haspopup="true" size="icon" variant="ghost"><MoreHorizontal className="h-4 w-4" /><span className="sr-only">Toggle menu</span></Button></DropdownMenuTrigger> <DropdownMenuContent align="end"> <DropdownMenuLabel>Actions</DropdownMenuLabel> <DropdownMenuItem onClick={() => handleOpenViewDialog(fulfillment.id)}><Eye className="mr-2 h-4 w-4" /> View Details</DropdownMenuItem> <DropdownMenuItem> <Printer className="mr-2 h-4 w-4" /> Print Slip </DropdownMenuItem> <DropdownMenuItem onSelect={() => { setSelectedFulfillmentIds([fulfillment.id]); setIsBatchDeleteFulfillmentDialogOpen(true); }} className="text-destructive focus:text-destructive focus:bg-destructive/10"><Trash2 className="mr-2 h-4 w-4" /> Delete Record</DropdownMenuItem> </DropdownMenuContent> </DropdownMenu> </TableCell>
                                </TableRow> ))
                                ) : ( <TableRow><TableCell colSpan={9} className="h-24 text-center">No fulfillment records found matching your criteria.</TableCell></TableRow> )}
                            </TableBody>
                        </Table>
                    </div>
                    {isClient ? (totalPages > 1 && ( <div className="flex flex-col sm:flex-row items-center justify-between space-y-2 sm:space-y-0 pt-4"> <span className="text-sm text-muted-foreground mb-2 sm:mb-0"> Page {currentPage} of {totalPages} </span> <div className="flex space-x-2"> <Button variant="outline" size="sm" onClick={handlePreviousPage} disabled={currentPage === 1}><ChevronLeft className="h-4 w-4 md:mr-1" /><span className="hidden md:inline">Previous</span></Button> <Button variant="outline" size="sm" onClick={handleNextPage} disabled={currentPage === totalPages}><span className="hidden md:inline">Next</span><ChevronRight className="h-4 w-4 md:ml-1" /></Button> </div> </div> ))
                    : ( <div className="pt-4 flex flex-col sm:flex-row items-center justify-between space-y-2 sm:space-y-0 min-h-[52px]"> <Skeleton className="h-5 w-20 rounded-md" /> <div className="flex space-x-2"> <Skeleton className="h-9 w-[90px] rounded-md" /> <Skeleton className="h-9 w-[70px] rounded-md" /> </div> </div> )}
                </CardContent>
            </Card>

            {/* Add/Fulfill Fulfillment Dialog */}
            <Dialog open={isAddFulfillmentDialogOpen} onOpenChange={(isOpen) => { if (isOpen) openAddFulfillmentDialog(fulfillingRequisitionId || undefined); else { closeAddFulfillmentDialog(); addFulfillmentForm.reset(); }}}>
                <DialogContent className="sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>{linkedRequisitionForDialog ? `Fulfill Requisition ${linkedRequisitionForDialog.requisitionNumber}` : "New Impromptu Fulfillment"}</DialogTitle>
                        <DialogDescription>{linkedRequisitionForDialog ? "Adjust quantities as needed before fulfilling." : "Record items fulfilled directly."}</DialogDescription>
                    </DialogHeader>
                    <Form {...addFulfillmentForm}>
                        <form onSubmit={addFulfillmentForm.handleSubmit(handleAddFulfillmentSubmit)}>
                            <FulfillmentForm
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
            
            {/* View Fulfillment Dialog */}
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
                            <p><span className="font-semibold">Type:</span> <Badge variant={viewingFulfillment.type === 'Requisition' ? 'secondary' : 'outline'}>{viewingFulfillment.type}</Badge></p>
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


            <AlertDialog open={isBatchDeleteFulfillmentDialogOpen} onOpenChange={setIsBatchDeleteFulfillmentDialogOpen}>
                <AlertDialogContent> <AlertDialogHeader><AlertDialogTitle>Delete Selected Fulfillment Records?</AlertDialogTitle><AlertDialogDescription>Are you sure you want to delete {selectedFulfillmentIds.length} fulfillment record(s)? This action cannot be undone.</AlertDialogDescription></AlertDialogHeader> <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={executeBatchDeleteFulfillment} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete Records</AlertDialogAction></AlertDialogFooter> </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}

