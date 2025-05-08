
'use client';

import * as React from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MoreHorizontal, PlusCircle, Eye, Printer, FileDown, ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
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
import { useIssuanceStore, useInventoryStore, useSettingsStore, useRequisitionStore, useUIDialogStore } from '@/lib/store';
import type { Issue, IssueType, Item, Requisition, StaffMember, Grade } from "@/lib/types";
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
import { issuanceFormSchema, type IssuanceFormValues } from '@/lib/schemas';
import { IssuanceForm } from '@/components/issuance-form';
import Link from 'next/link';


const ITEMS_PER_PAGE = 10;

export default function IssuancePage() {
    const { issues, deleteIssue, deleteMultipleIssues, addIssue: addIssueToStore } = useIssuanceStore(); 
    const { getItemById, updateItem: updateInventoryItem } = useInventoryStore();
    const { staffMembers, grades } = useSettingsStore();
    const { getRequisitionById, updateRequisitionStatus } = useRequisitionStore();
    const { 
        isAddIssuanceDialogOpen, openAddIssuanceDialog, closeAddIssuanceDialog, fulfillingRequisitionId 
    } = useUIDialogStore();
    
    const { toast } = useToast();
    const [currentPage, setCurrentPage] = React.useState(1);
    const [searchTerm, setSearchTerm] = React.useState('');
    const [typeFilter, setTypeFilter] = React.useState<IssueType | 'all'>('all');
    const [isClient, setIsClient] = React.useState(false);

    const [selectedIssueIds, setSelectedIssueIds] = React.useState<string[]>([]);
    const [isBatchDeleteIssueDialogOpen, setIsBatchDeleteIssueDialogOpen] = React.useState(false);
    
    const [viewingIssue, setViewingIssue] = React.useState<Issue | null>(null);
    const [isViewIssueDialogOpen, setIsViewIssueDialogOpen] = React.useState(false);


    const addIssuanceForm = useForm<IssuanceFormValues>({
        resolver: zodResolver(issuanceFormSchema),
        defaultValues: {
          recipientType: "", recipientId: "", notes: "", items: [{ itemId: "", quantityIssued: 1 }], requisitionId: undefined,
        },
    });

    React.useEffect(() => { setIsClient(true); logAuditEvent('VIEW_ISSUANCE_LOG', 'User viewed issuance log page.'); }, []);
    
    const linkedRequisitionForDialog = fulfillingRequisitionId ? getRequisitionById(fulfillingRequisitionId) : null;

    const filteredIssues = React.useMemo(() => {
        return issues.filter(issue => {
            const matchesSearch = searchTerm === '' ||
                issue.itemName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                issue.issuedTo.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (issue.requisitionId && issue.requisitionId.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (issue.notes && issue.notes.toLowerCase().includes(searchTerm.toLowerCase()));
            const matchesType = typeFilter === 'all' || issue.type === typeFilter;
            return matchesSearch && matchesType;
        }).sort((a,b) => new Date(b.dateIssued).getTime() - new Date(a.dateIssued).getTime()); 
    }, [issues, searchTerm, typeFilter]);

    const totalPages = Math.ceil(filteredIssues.length / ITEMS_PER_PAGE);
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    const currentIssues = filteredIssues.slice(startIndex, endIndex);

    const handlePreviousPage = () => { setCurrentPage((prev) => Math.max(prev - 1, 1)); setSelectedIssueIds([]); };
    const handleNextPage = () => { setCurrentPage((prev) => Math.min(prev + 1, totalPages)); setSelectedIssueIds([]); };
    const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => { setSearchTerm(event.target.value); setCurrentPage(1); };
    const handleTypeChange = (value: string) => { setTypeFilter(value as IssueType | 'all'); setCurrentPage(1); };
    
    const handleOpenAddIssuanceDialog = (requisitionId?: string) => {
        openAddIssuanceDialog(requisitionId); // This now sets fulfillingRequisitionId in the store
        // Form reset is handled by IssuanceForm's useEffect based on linkedRequisition
    };


    const handleAddIssuanceSubmit = (values: IssuanceFormValues) => {
        const issuedTo = values.recipientType === 'Staff'
            ? staffMembers.find(s => s.id === values.recipientId)
            : grades.find(g => g.id === values.recipientId);

        if (!issuedTo) {
            logAuditEvent('CREATE_ISSUANCE_FAILURE', `Invalid recipient: Type - ${values.recipientType}, ID - ${values.recipientId}`, 'failure', undefined, undefined, undefined, values);
            toast({ title: "Error", description: "Invalid recipient selected.", variant: "destructive" });
            return;
        }

        for (const issuedItem of values.items) {
            const stockItem = getItemById(issuedItem.itemId);
            if (!stockItem || stockItem.quantity < issuedItem.quantityIssued) {
                logAuditEvent('CREATE_ISSUANCE_FAILURE', `Insufficient stock for item ID ${issuedItem.itemId}. Required: ${issuedItem.quantityIssued}, Available: ${stockItem?.quantity || 0}`, 'failure', undefined, issuedItem.itemId, undefined, values);
                toast({ title: "Insufficient Stock", description: `Not enough stock for "${stockItem?.name || issuedItem.itemId}". Available: ${stockItem?.quantity || 0}. Quantity requested: ${issuedItem.quantityIssued}`, variant: "destructive" });
                return;
            }
        }

        try {
            const issuedItemsDetails: any[] = [];
            values.items.forEach(issuedItem => {
                 const stockItem = getItemById(issuedItem.itemId); 
                 if (stockItem) {
                    const newIssue = addIssueToStore({
                        itemId: issuedItem.itemId, itemName: stockItem.name, quantityIssued: issuedItem.quantityIssued,
                        issuedTo: { id: issuedTo.id, name: issuedTo.name, type: values.recipientType as 'Staff' | 'Grade' },
                        issuedBy: "staff-current-user-mock", type: values.requisitionId ? 'Requisition' : 'Impromptu',
                        requisitionId: values.requisitionId, notes: values.notes,
                    });
                    issuedItemsDetails.push({itemId: newIssue.itemId, itemName: newIssue.itemName, quantity: newIssue.quantityIssued});
                    updateInventoryItem(stockItem.id, { quantity: stockItem.quantity - issuedItem.quantityIssued });
                 }
            });

            if (values.requisitionId) {
                const requisition = getRequisitionById(values.requisitionId);
                if (requisition) {
                    const allItemsFullyIssued = requisition.items.every(reqItem => { const issued = values.items.find(issItem => issItem.itemId === reqItem.itemId); return issued && issued.quantityIssued >= reqItem.quantityRequested; });
                    const someItemsIssued = requisition.items.some(reqItem => { const issued = values.items.find(issItem => issItem.itemId === reqItem.itemId); return issued && issued.quantityIssued > 0; });
                    if (allItemsFullyIssued) updateRequisitionStatus(values.requisitionId, 'Issued');
                    else if (someItemsIssued) updateRequisitionStatus(values.requisitionId, 'Partially Issued');
                }
            }
            logAuditEvent(values.requisitionId ? 'FULFILL_REQUISITION' : 'CREATE_IMPROMPTU_ISSUANCE', `Items issued to ${issuedTo.name}. Items: ${JSON.stringify(issuedItemsDetails)}`, 'success', undefined, values.requisitionId, undefined, values);
            toast({ title: "Items Issued", description: "The issuance has been recorded and stock updated." });
            closeAddIssuanceDialog();
        } catch (error: any) {
            logAuditEvent(values.requisitionId ? 'FULFILL_REQUISITION_FAILURE' : 'CREATE_IMPROMPTU_ISSUANCE_FAILURE', `Failed to record issuance: ${error.message}`, 'failure', undefined, values.requisitionId, undefined, values);
            toast({ title: "Error", description: "Failed to record issuance. Please try again.", variant: "destructive" });
        }
    };

    const executeBatchDeleteIssue = () => {
        deleteMultipleIssues(selectedIssueIds);
        logAuditEvent('BATCH_DELETE_ISSUANCES', `Deleted ${selectedIssueIds.length} issuance records.`, 'success', undefined, selectedIssueIds.join(', '));
        toast({ title: `${selectedIssueIds.length} Issuance Record(s) Deleted`, description: "Selected issuance records have been removed." });
        setIsBatchDeleteIssueDialogOpen(false); setSelectedIssueIds([]);
    };
    const handleSelectAllIssues = (checked: boolean) => { setSelectedIssueIds(checked ? currentIssues.map(issue => issue.id) : []); };
    const handleSelectIssue = (issueId: string, checked: boolean) => { setSelectedIssueIds(checked ? [...selectedIssueIds, issueId] : selectedIssueIds.filter(id => id !== issueId)); };
    const handleOpenViewDialog = (issueId: string) => { const issue = issues.find(i => i.id === issueId); if(issue){ setViewingIssue(issue); setIsViewIssueDialogOpen(true); }};

    const isSelectAllIssuesIndeterminate = selectedIssueIds.length > 0 && selectedIssueIds.length < currentIssues.length;
    const isSelectAllIssuesChecked = selectedIssueIds.length === currentIssues.length && currentIssues.length > 0;
    let selectAllIssuesCheckedState: boolean | 'indeterminate' = false;
    if (isClient){ if (isSelectAllIssuesIndeterminate) selectAllIssuesCheckedState = 'indeterminate'; else if (isSelectAllIssuesChecked) selectAllIssuesCheckedState = true; }

    return (
        <div className="flex flex-col gap-6 md:gap-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <h1 className="text-2xl sm:text-3xl font-bold">Inventory Issuance Log</h1>
                <div className="flex gap-2 w-full sm:w-auto">
                    {selectedIssueIds.length > 0 && ( <Button variant="destructive" onClick={() => setIsBatchDeleteIssueDialogOpen(true)} className="w-full sm:w-auto"> <Trash2 className="mr-2 h-4 w-4" /> Delete ({selectedIssueIds.length}) </Button> )}
                    <Button onClick={() => handleOpenAddIssuanceDialog()} className="w-full sm:w-auto"> <PlusCircle className="mr-2 h-4 w-4" /> New Impromptu Issue </Button>
                </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4">
                <Input placeholder="Search by Item, Issued To, Notes..." value={searchTerm} onChange={handleSearchChange} className="w-full sm:max-w-xs md:max-w-sm" />
                 <Select value={typeFilter} onValueChange={handleTypeChange}>
                    <SelectTrigger className="w-full sm:w-[180px]"><SelectValue placeholder="Filter by type" /></SelectTrigger>
                    <SelectContent> <SelectItem value="all">All Types</SelectItem> <SelectItem value="Requisition">Requisition</SelectItem> <SelectItem value="Impromptu">Impromptu</SelectItem> </SelectContent>
                </Select>
                 <Button variant="outline" className="w-full sm:w-auto"> <FileDown className="mr-2 h-4 w-4" /> Export Log </Button>
            </div>

            <Card>
                <CardHeader><CardTitle>Issuance History</CardTitle><CardDescription>Record of all items issued from inventory.</CardDescription></CardHeader>
                <CardContent>
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader><TableRow>
                                <TableHead padding="checkbox" className="w-[40px] sm:w-auto"><Checkbox checked={selectAllIssuesCheckedState} onCheckedChange={(checked) => handleSelectAllIssues(Boolean(checked))} aria-label="Select all issuance records on this page" disabled={!isClient || currentIssues.length === 0}/></TableHead>
                                <TableHead>Date</TableHead><TableHead>Item Name</TableHead><TableHead className="text-right">Qty</TableHead><TableHead>Issued To</TableHead><TableHead>Type</TableHead><TableHead className="hidden md:table-cell">Req No.</TableHead><TableHead className="hidden lg:table-cell">Notes</TableHead><TableHead className="text-right"><span className="sr-only">Actions</span></TableHead>
                            </TableRow></TableHeader>
                            <TableBody>
                                {!isClient && currentIssues.length === 0 && issues.length > 0 ? ( Array(5).fill(null).map((_, index) => ( <TableRow key={`skeleton-issue-${index}`}> <TableCell><Skeleton className="h-5 w-5 rounded" /></TableCell> <TableCell><Skeleton className="h-5 w-24 rounded" /></TableCell> <TableCell><Skeleton className="h-5 w-32 rounded" /></TableCell> <TableCell className="text-right"><Skeleton className="h-5 w-10 rounded ml-auto" /></TableCell> <TableCell><Skeleton className="h-5 w-28 rounded" /></TableCell> <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell> <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-16 rounded" /></TableCell> <TableCell className="hidden lg:table-cell"><Skeleton className="h-5 w-36 rounded" /></TableCell> <TableCell className="text-right"><Skeleton className="h-8 w-8 rounded" /></TableCell> </TableRow> ))
                                ) : currentIssues.length > 0 ? ( currentIssues.map((issue) => ( <TableRow key={issue.id} data-state={selectedIssueIds.includes(issue.id) ? "selected" : ""}>
                                    <TableCell padding="checkbox"><Checkbox checked={selectedIssueIds.includes(issue.id)} onCheckedChange={(checked) => handleSelectIssue(issue.id, Boolean(checked))} aria-label={`Select issuance record for ${issue.itemName}`}/></TableCell>
                                    <TableCell><ClientOnlyDate date={issue.dateIssued} /></TableCell><TableCell className="font-medium">{issue.itemName}</TableCell><TableCell className="text-right">{issue.quantityIssued}</TableCell><TableCell>{issue.issuedTo.name} ({issue.issuedTo.type})</TableCell>
                                    <TableCell><Badge variant={issue.type === 'Requisition' ? 'secondary' : 'outline'} className="whitespace-nowrap">{issue.type}</Badge></TableCell>
                                    <TableCell className="hidden md:table-cell">{issue.requisitionId ?? 'N/A'}</TableCell><TableCell className="hidden lg:table-cell truncate max-w-xs">{issue.notes ?? '-'}</TableCell>
                                    <TableCell className="text-right"> <DropdownMenu> <DropdownMenuTrigger asChild><Button aria-haspopup="true" size="icon" variant="ghost"><MoreHorizontal className="h-4 w-4" /><span className="sr-only">Toggle menu</span></Button></DropdownMenuTrigger> <DropdownMenuContent align="end"> <DropdownMenuLabel>Actions</DropdownMenuLabel> <DropdownMenuItem onClick={() => handleOpenViewDialog(issue.id)}><Eye className="mr-2 h-4 w-4" /> View Details</DropdownMenuItem> <DropdownMenuItem> <Printer className="mr-2 h-4 w-4" /> Print Slip </DropdownMenuItem> <DropdownMenuItem onSelect={() => { setSelectedIssueIds([issue.id]); setIsBatchDeleteIssueDialogOpen(true); }} className="text-destructive focus:text-destructive focus:bg-destructive/10"><Trash2 className="mr-2 h-4 w-4" /> Delete Record</DropdownMenuItem> </DropdownMenuContent> </DropdownMenu> </TableCell>
                                </TableRow> ))
                                ) : ( <TableRow><TableCell colSpan={9} className="h-24 text-center">No issuance records found matching your criteria.</TableCell></TableRow> )}
                            </TableBody>
                        </Table>
                    </div>
                    {isClient ? (totalPages > 1 && ( <div className="flex flex-col sm:flex-row items-center justify-between space-y-2 sm:space-y-0 pt-4"> <span className="text-sm text-muted-foreground mb-2 sm:mb-0"> Page {currentPage} of {totalPages} </span> <div className="flex space-x-2"> <Button variant="outline" size="sm" onClick={handlePreviousPage} disabled={currentPage === 1}><ChevronLeft className="h-4 w-4 md:mr-1" /><span className="hidden md:inline">Previous</span></Button> <Button variant="outline" size="sm" onClick={handleNextPage} disabled={currentPage === totalPages}><span className="hidden md:inline">Next</span><ChevronRight className="h-4 w-4 md:ml-1" /></Button> </div> </div> ))
                    : ( <div className="pt-4 flex flex-col sm:flex-row items-center justify-between space-y-2 sm:space-y-0 min-h-[52px]"> <Skeleton className="h-5 w-20 rounded-md" /> <div className="flex space-x-2"> <Skeleton className="h-9 w-[90px] rounded-md" /> <Skeleton className="h-9 w-[70px] rounded-md" /> </div> </div> )}
                </CardContent>
            </Card>

            {/* Add/Fulfill Issuance Dialog */}
            <Dialog open={isAddIssuanceDialogOpen} onOpenChange={(isOpen) => isOpen ? openAddIssuanceDialog(fulfillingRequisitionId || undefined) : closeAddIssuanceDialog()}>
                <DialogContent className="sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>{linkedRequisitionForDialog ? `Fulfill Requisition ${linkedRequisitionForDialog.requisitionNumber}` : "New Impromptu Issuance"}</DialogTitle>
                        <DialogDescription>{linkedRequisitionForDialog ? "Adjust quantities as needed before issuing." : "Record items issued directly."}</DialogDescription>
                    </DialogHeader>
                    <Form {...addIssuanceForm}>
                        <form onSubmit={addIssuanceForm.handleSubmit(handleAddIssuanceSubmit)}>
                            <IssuanceForm
                                form={addIssuanceForm}
                                staffMembers={staffMembers}
                                grades={grades}
                                linkedRequisition={linkedRequisitionForDialog}
                            />
                            <DialogFooter className="pt-6">
                                <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
                                <Button type="submit" disabled={addIssuanceForm.formState.isSubmitting}>{addIssuanceForm.formState.isSubmitting ? "Issuing..." : "Record Issuance"}</Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>
            
            {/* View Issuance Dialog */}
            <Dialog open={isViewIssueDialogOpen} onOpenChange={setIsViewIssueDialogOpen}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Issuance Details</DialogTitle>
                        <DialogDescription>
                             Record for item "{viewingIssue?.itemName}" issued on <ClientOnlyDate date={viewingIssue?.dateIssued || new Date()} />.
                        </DialogDescription>
                    </DialogHeader>
                    {viewingIssue ? (
                         <div className="grid gap-3 py-4 text-sm">
                            <p><span className="font-semibold">Item:</span> {viewingIssue.itemName}</p>
                            <p><span className="font-semibold">Quantity Issued:</span> {viewingIssue.quantityIssued}</p>
                            <p><span className="font-semibold">Issued To:</span> {viewingIssue.issuedTo.name} ({viewingIssue.issuedTo.type})</p>
                            <p><span className="font-semibold">Issued By:</span> {viewingIssue.issuedBy}</p> {/* TODO: Resolve staff name */}
                            <p><span className="font-semibold">Type:</span> <Badge variant={viewingIssue.type === 'Requisition' ? 'secondary' : 'outline'}>{viewingIssue.type}</Badge></p>
                            {viewingIssue.requisitionId && <p><span className="font-semibold">Requisition No:</span> {viewingIssue.requisitionId}</p>}
                            {viewingIssue.notes && <p><span className="font-semibold">Notes:</span> {viewingIssue.notes}</p>}
                        </div>
                    ) : <p className="text-muted-foreground">Loading details...</p>}
                    <DialogFooter>
                        <Button variant="outline" onClick={() => { /* TODO: Print Logic */ toast({title: "Print action", description: "Print slip functionality to be implemented."})}}> <Printer className="mr-2 h-4 w-4" /> Print Slip </Button>
                        <DialogClose asChild><Button type="button">Close</Button></DialogClose>
                    </DialogFooter>
                </DialogContent>
            </Dialog>


            <AlertDialog open={isBatchDeleteIssueDialogOpen} onOpenChange={setIsBatchDeleteIssueDialogOpen}>
                <AlertDialogContent> <AlertDialogHeader><AlertDialogTitle>Delete Selected Issuance Records?</AlertDialogTitle><AlertDialogDescription>Are you sure you want to delete {selectedIssueIds.length} issuance record(s)? This action cannot be undone.</AlertDialogDescription></AlertDialogHeader> <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={executeBatchDeleteIssue} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete Records</AlertDialogAction></AlertDialogFooter> </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
