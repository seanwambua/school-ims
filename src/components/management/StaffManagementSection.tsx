
'use client';

import * as React from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PlusCircle, Trash2, Edit } from "lucide-react";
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
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useSettingsStore, useUIDialogStore } from '@/lib/store';
import { staffFormSchema, type StaffFormValues } from '@/lib/schemas';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Skeleton } from '@/components/ui/skeleton';
// import { logAuditEvent, useCurrentUserIdentity } from '@/lib/audit-logger'; // Audit logging disabled
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import type { StaffMember } from '@/lib/types';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getDisplayValue, prepareOptionalValueForStorage, prepareValueForStorage } from '@/lib/utils';

export function StaffManagementSection() {
    const { toast } = useToast();
    // const currentUser = useCurrentUserIdentity(); // Audit logging disabled
    const { 
        staffMembers: storeStaffMembers, 
        addStaffMember: addStaffMemberToStore, 
        updateStaffMember: updateStaffMemberInStore, 
        deleteStaffMember: deleteStaffMemberFromStore, 
        deleteMultipleStaffMembers, 
        getStaffMemberById 
    } = useSettingsStore();
    
    const {
        isAddItemDialogOpen: isStaffFormDialogOpen,
        openAddItemDialog: openStaffFormDialog,
        closeAddItemDialog: closeStaffFormDialog,
        editingItemId: editingStaffId,
        openEditItemDialog: openEditStaffDialog,
        closeEditItemDialog: closeEditStaffDialog,
    } = useUIDialogStore();

    const [isClient, setIsClient] = React.useState(false);
    const [isDeleteStaffAlertDialogOpen, setIsDeleteStaffAlertDialogOpen] = React.useState(false);
    const [staffToDeleteId, setStaffToDeleteId] = React.useState<string | null>(null);
    const [selectedStaffIds, setSelectedStaffIds] = React.useState<string[]>([]);
    const [isBatchDeleteStaffDialogOpen, setIsBatchDeleteStaffDialogOpen] = React.useState(false);

    const staffToEdit = editingStaffId ? getStaffMemberById(editingStaffId) : null;
    const staffAboutToBeDeleted = staffToDeleteId ? getStaffMemberById(staffToDeleteId) : null;

    const form = useForm<StaffFormValues>({
        resolver: zodResolver(staffFormSchema),
        defaultValues: { name: "", role: "", department: "", email: "", phone: "" },
    });

    React.useEffect(() => setIsClient(true), []);

    React.useEffect(() => {
        if (isStaffFormDialogOpen && editingStaffId) {
            const currentStaff = getStaffMemberById(editingStaffId); // Gets raw from store
            if (currentStaff && editingStaffId === currentStaff.id) {
                form.reset({
                    name: getDisplayValue(currentStaff.name), // Decrypt for form
                    role: getDisplayValue(currentStaff.role), // Decrypt
                    department: getDisplayValue(currentStaff.department), // Decrypt
                    email: getDisplayValue(currentStaff.email), // Decrypt
                    phone: getDisplayValue(currentStaff.phone), // Decrypt
                });
            }
        } else if (isStaffFormDialogOpen && !editingStaffId) {
             form.reset({ name: "", role: "", department: "", email: "", phone: "" });
        }
    }, [staffToEdit, isStaffFormDialogOpen, editingStaffId, form, getStaffMemberById]); // Added getStaffMemberById


    const handleOpenStaffFormDialogInternal = (staffId?: string) => {
        if (staffId) {
            openEditStaffDialog(staffId); 
        } else {
            form.reset({ name: "", role: "", department: "", email: "", phone: "" });
            openStaffFormDialog(); 
        }
    };

    const handleCloseStaffFormDialogInternal = () => {
        if (editingStaffId) {
            closeEditStaffDialog();
        } else {
            closeStaffFormDialog();
        }
        form.reset({ name: "", role: "", department: "", email: "", phone: "" });
    }

    const handleStaffDialogSubmit = (values: StaffFormValues) => {
        // Values from the form are plain text. They will be prepared for storage by the store actions.
        const staffPayload = {
            name: values.name,
            role: values.role,
            department: values.department,
            email: values.email,
            phone: values.phone,
        };
        
        if (editingStaffId && staffToEdit) {
            const oldValuesDisplay = { // For logging, use display values of old state
                name: getDisplayValue(staffToEdit.name),
                role: getDisplayValue(staffToEdit.role),
                department: getDisplayValue(staffToEdit.department),
            };
            const result = updateStaffMemberInStore(editingStaffId, staffPayload); // Store action handles encryption
             if(result.success && result.data){
                // logAuditEvent({action: 'UPDATE_STAFF', details: `Updated staff member from "${oldValuesDisplay.name}" to "${values.name}" (ID: ${editingStaffId})`, status: 'success', userContext: currentUser, targetId: editingStaffId, previousState: oldValuesDisplay, newState: values}); // Audit logging disabled
                toast({ title: "Staff Updated", description: `"${values.name}" updated.` });
                handleCloseStaffFormDialogInternal();
            } else {
                form.setError(result.message?.toLowerCase().includes("name") ? "name" : "role", {type: "manual", message: result.message || "Failed to update staff member."});
                toast({ title: "Error", description: result.message || "Failed to update staff member.", variant: "destructive"});
            }

        } else {
            const result = addStaffMemberToStore(staffPayload); // Store action handles encryption
            if(result.success && result.data){
                // logAuditEvent({action: 'ADD_STAFF', details: `Added staff member "${values.name}"`, status: 'success', userContext: currentUser, targetId: result.data.id, newState: values}); // Audit logging disabled
                toast({ title: "Staff Added", description: `"${values.name}" added.` });
                handleCloseStaffFormDialogInternal();
            } else {
                 form.setError(result.message?.toLowerCase().includes("name") ? "name" : "role", {type: "manual", message: result.message || "Failed to add staff member."});
                 toast({ title: "Error", description: result.message || "Failed to add staff member.", variant: "destructive"});
            }
        }
    };

    const handleDeleteStaffConfirmation = (currentStaffId: string) => {
        setStaffToDeleteId(currentStaffId);
        setIsDeleteStaffAlertDialogOpen(true);
    };

    const executeDeleteStaff = () => {
        const staffToDelete = staffAboutToBeDeleted ? getStaffMemberById(staffAboutToBeDeleted.id) : null;
        if (staffToDelete) {
            const displayStaffName = getDisplayValue(staffToDelete.name);
            deleteStaffMemberFromStore(staffToDelete.id);
            // logAuditEvent({action: 'DELETE_STAFF', details: `Deleted staff member "${displayStaffName}"`, status: 'success', userContext: currentUser, targetId: staffToDelete.id, previousState: {name: displayStaffName, role: getDisplayValue(staffToDelete.role)}}); // Audit logging disabled
            toast({ title: "Staff Member Deleted", description: `"${displayStaffName}" removed.`, variant: "destructive" });
            setIsDeleteStaffAlertDialogOpen(false);
            setStaffToDeleteId(null);
        }
    };

    const executeBatchDeleteStaff = () => {
        const staffToDeleteDetails = selectedStaffIds
            .map(id => getStaffMemberById(id))
            .filter(Boolean)
            .map(s => ({ id: s!.id, name: getDisplayValue(s!.name) })); // Get display names for logging

        deleteMultipleStaffMembers(selectedStaffIds);
        // logAuditEvent({action: 'BATCH_DELETE_STAFF', details: `Deleted ${selectedStaffIds.length} staff members. IDs: ${selectedStaffIds.join(', ')}`, status: 'success', userContext: currentUser, previousState: staffToDeleteDetails}); // Audit logging disabled
        toast({ title: `${selectedStaffIds.length} Staff Member(s) Deleted`, description: "Selected staff members have been removed." });
        setIsBatchDeleteStaffDialogOpen(false);
        setSelectedStaffIds([]);
    };
    
    const handleSelectAllStaff = (checked: boolean | 'indeterminate') => {
      setSelectedStaffIds(checked === true ? displayStaffMembers.map(s => s.id) : []);
    };
    const handleSelectStaff = (staffId: string, checked: boolean) => {
      setSelectedStaffIds(checked ? [...selectedStaffIds, staffId] : selectedStaffIds.filter(id => id !== staffId));
    };
    
    const displayStaffMembers = React.useMemo(() => {
        if (!isClient) return [];
        return storeStaffMembers
            .filter(s => s && typeof s.id === 'string' && s.id.trim() !== "" && typeof s.name === 'string' && s.name.trim() !== "")
            .map(s => ({
                ...s,
                name: getDisplayValue(s.name),
                role: getDisplayValue(s.role),
                department: getDisplayValue(s.department),
                email: getDisplayValue(s.email),
                phone: getDisplayValue(s.phone),
            }));
    }, [isClient, storeStaffMembers]);

    const isSelectAllStaffIndeterminate = selectedStaffIds.length > 0 && selectedStaffIds.length < displayStaffMembers.length;
    const isSelectAllStaffChecked = displayStaffMembers.length > 0 && selectedStaffIds.length === displayStaffMembers.length;
    let selectAllStaffCheckedState: boolean | 'indeterminate' = false;
    if (isClient && displayStaffMembers.length > 0) {
        if (isSelectAllStaffIndeterminate) selectAllStaffCheckedState = 'indeterminate';
        else if (isSelectAllStaffChecked) selectAllStaffCheckedState = true;
    }

    return (
        <Card>
            {/* CardHeader and Content structure kept from original SettingsPage example */}
            <CardHeader>
                <CardTitle>Staff Members</CardTitle>
                <CardDescription>Manage school staff members.</CardDescription>
            </CardHeader>
            <CardContent>
                 <div className="flex items-center justify-end gap-2 mb-4">
                    {selectedStaffIds.length > 0 && (
                        <Button variant="destructive" size="sm" onClick={() => setIsBatchDeleteStaffDialogOpen(true)}>
                            <Trash2 className="mr-2 h-4 w-4"/> Delete Selected ({selectedStaffIds.length})
                        </Button>
                    )}
                    <Button onClick={() => handleOpenStaffFormDialogInternal()} size="sm"><PlusCircle className="mr-2 h-4 w-4"/>Add Staff</Button>
                </div>
                <ScrollArea className="h-[300px] sm:h-[350px] md:h-[400px] lg:h-[450px] xl:h-[500px] pr-1"> 
                     <Table>
                        <TableHeader><TableRow><TableHead padding="checkbox" className="w-[40px] sm:w-auto"><Checkbox checked={selectAllStaffCheckedState} onCheckedChange={handleSelectAllStaff} aria-label="Select all staff members" disabled={!isClient || displayStaffMembers.length === 0}/></TableHead><TableHead>Name</TableHead><TableHead>Role</TableHead><TableHead className="hidden sm:table-cell">Department</TableHead><TableHead className="hidden md:table-cell">Email</TableHead><TableHead className="hidden lg:table-cell">Phone</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                        <TableBody>
                            {!isClient && displayStaffMembers.length === 0 ? (
                                Array(3).fill(null).map((_, index) => (
                                    <TableRow key={`skel-staff-${index}`}><TableCell><Skeleton className="h-5 w-5 rounded-md"/></TableCell><TableCell><Skeleton className="h-5 w-24 rounded-md" /></TableCell><TableCell><Skeleton className="h-5 w-20 rounded-md" /></TableCell><TableCell className="hidden sm:table-cell"><Skeleton className="h-5 w-20 rounded-md" /></TableCell><TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-32 rounded-md" /></TableCell><TableCell className="hidden lg:table-cell"><Skeleton className="h-5 w-24 rounded-md" /></TableCell><TableCell className="text-right space-x-1"><Skeleton className="h-8 w-8 rounded-md inline-block" /><Skeleton className="h-8 w-8 rounded-md inline-block" /></TableCell></TableRow>
                                ))
                            ) : displayStaffMembers.length > 0 ? (
                                displayStaffMembers.map((s) => (
                                    <TableRow key={s.id} data-state={selectedStaffIds.includes(s.id) ? "selected" : ""}><TableCell padding="checkbox"><Checkbox checked={selectedStaffIds.includes(s.id)} onCheckedChange={(checked) => handleSelectStaff(s.id, Boolean(checked))} aria-label={`Select staff member ${s.name}`}/></TableCell><TableCell className="font-medium truncate max-w-[120px] sm:max-w-xs">{s.name}</TableCell><TableCell className="truncate max-w-[100px] sm:max-w-xs">{s.role}</TableCell><TableCell className="hidden sm:table-cell truncate max-w-[100px]">{s.department || '-'}</TableCell><TableCell className="hidden md:table-cell truncate max-w-[150px]">{s.email || '-'}</TableCell><TableCell className="hidden lg:table-cell truncate max-w-[120px]">{s.phone || '-'}</TableCell><TableCell className="text-right space-x-1"><Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleOpenStaffFormDialogInternal(s.id)} aria-label={`Edit ${s.name}`}><Edit className="h-4 w-4" /></Button><Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-8 w-8" onClick={() => handleDeleteStaffConfirmation(s.id)} aria-label={`Delete ${s.name}`}><Trash2 className="h-4 w-4" /></Button></TableCell></TableRow>
                                ))
                            ) : (
                                 <TableRow><TableCell colSpan={7} className="text-center h-24">No staff members defined.</TableCell></TableRow>
                            )}
                        </TableBody>
                    </Table>
                </ScrollArea>
            </CardContent>

            <Dialog open={isStaffFormDialogOpen} onOpenChange={(isOpen) => {if (!isOpen) handleCloseStaffFormDialogInternal();}}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{editingStaffId ? 'Edit Staff Member' : 'Add New Staff Member'}</DialogTitle>
                        <DialogDescription>
                            {editingStaffId && staffToEdit ? `Update details for ${getDisplayValue(staffToEdit.name)}.` : 'Enter the details for the new staff member.'}
                        </DialogDescription>
                    </DialogHeader>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(handleStaffDialogSubmit)} className="grid gap-4 py-4">
                            <FormField control={form.control} name="name" render={({ field }) => (<FormItem><FormLabel>Name *</FormLabel><FormControl><Input placeholder="e.g., John Doe" {...field} /></FormControl><FormMessage /></FormItem>)} />
                            <FormField control={form.control} name="role" render={({ field }) => (<FormItem><FormLabel>Role *</FormLabel><FormControl><Input placeholder="e.g., Teacher, Administrator" {...field} /></FormControl><FormMessage /></FormItem>)} />
                            <FormField control={form.control} name="department" render={({ field }) => (<FormItem><FormLabel>Department</FormLabel><FormControl><Input placeholder="e.g., Science, Administration" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} />
                            <FormField control={form.control} name="email" render={({ field }) => (<FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" placeholder="e.g., john.doe@school.org" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} />
                            <FormField control={form.control} name="phone" render={({ field }) => (<FormItem><FormLabel>Phone</FormLabel><FormControl><Input placeholder="e.g., +1-555-123-4567" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} />
                            <DialogFooter>
                                <DialogClose asChild><Button type="button" variant="outline" onClick={handleCloseStaffFormDialogInternal}>Cancel</Button></DialogClose>
                                <Button type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? (editingStaffId ? 'Saving...' : 'Adding...') : (editingStaffId ? 'Save Changes' : 'Add Staff')}</Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>
            {staffAboutToBeDeleted && (
                <AlertDialog open={isDeleteStaffAlertDialogOpen} onOpenChange={(isOpen) => {setIsDeleteStaffAlertDialogOpen(isOpen); if(!isOpen) setStaffToDeleteId(null);}}>
                    <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Are you sure?</AlertDialogTitle><AlertDialogDescription>Deleting staff member "{getDisplayValue(staffAboutToBeDeleted.name)}" cannot be undone.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel onClick={() => {setIsDeleteStaffAlertDialogOpen(false); setStaffToDeleteId(null);}}>Cancel</AlertDialogCancel><AlertDialogAction onClick={executeDeleteStaff} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
                </AlertDialog>
            )}
            <AlertDialog open={isBatchDeleteStaffDialogOpen} onOpenChange={setIsBatchDeleteStaffDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader><AlertDialogTitle>Delete Selected Staff Members?</AlertDialogTitle><AlertDialogDescription>Are you sure you want to delete {selectedStaffIds.length} staff member(s)? This action cannot be undone.</AlertDialogDescription></AlertDialogHeader>
                    <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={executeBatchDeleteStaff} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete Staff</AlertDialogAction></AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </Card>
    );
}

