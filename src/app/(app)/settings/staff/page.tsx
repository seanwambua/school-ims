

'use client';

import * as React from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PlusCircle, Trash2, Edit, ArrowLeft } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import type { StaffMember } from '@/lib/types';
import { staffFormSchema, type StaffFormValues } from '@/lib/schemas';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from "react-hook-form";
import { Skeleton } from '@/components/ui/skeleton';
import { logAuditEvent } from '@/lib/audit-logger';


export default function StaffSettingsPage() {
    const { toast } = useToast();
    const { staffMembers, addStaffMember: addStaffMemberToStore, updateStaffMember: updateStaffMemberInStore, deleteStaffMember: deleteStaffMemberFromStore, getStaffMemberById } = useSettingsStore();
    const { 
        isAddItemDialogOpen: isStaffFormDialogOpen,
        openAddItemDialog: openStaffFormDialog,    
        closeAddItemDialog: closeStaffFormDialog,
        editingItemId: editingStaffId, 
        openEditItemDialog: openEditStaffDialog, 
    } = useUIDialogStore();
    
    const [isClient, setIsClient] = React.useState(false);
    
    const [isDeleteStaffAlertDialogOpen, setIsDeleteStaffAlertDialogOpen] = React.useState(false);
    const [staffToDeleteId, setStaffToDeleteId] = React.useState<string | null>(null);

    const staffToEdit = editingStaffId ? getStaffMemberById(editingStaffId) : null;
    const staffAboutToBeDeleted = staffToDeleteId ? getStaffMemberById(staffToDeleteId) : null;

    const form = useForm<StaffFormValues>({
        resolver: zodResolver(staffFormSchema),
        defaultValues: { name: "", role: "" },
    });

    React.useEffect(() => {
        setIsClient(true);
        logAuditEvent('VIEW_STAFF_SETTINGS_PAGE', 'User viewed staff management page.');
    }, []);


    React.useEffect(() => {
        if (staffToEdit && isStaffFormDialogOpen && editingStaffId === staffToEdit.id) { 
            form.reset({ name: staffToEdit.name, role: staffToEdit.role });
        } else if (!isStaffFormDialogOpen) { 
            form.reset({ name: "", role: "" });
        }
    }, [staffToEdit, isStaffFormDialogOpen, editingStaffId, form]);

    const handleOpenStaffFormDialogInternal = (staffId?: string) => {
        if (staffId) {
            openEditStaffDialog(staffId); 
        } else {
            form.reset({ name: "", role: "" }); 
            openStaffFormDialog(); 
        }
    };
    
    const handleCloseStaffFormDialogInternal = () => {
        closeStaffFormDialog(); // This resets both isAddItemDialogOpen and editingItemId in the store
    }


    const handleStaffDialogSubmit = (values: StaffFormValues) => {
        if (editingStaffId && staffToEdit) { 
            const oldValues = { ...staffToEdit };
            updateStaffMemberInStore(editingStaffId, { name: values.name.trim(), role: values.role.trim() });
            logAuditEvent('UPDATE_STAFF', `Updated staff member "${values.name.trim()}" (ID: ${editingStaffId})`, 'success', undefined, editingStaffId, oldValues, values);
            toast({ title: "Staff Updated", description: `"${values.name.trim()}" updated.` });
        } else {
            const newStaff = addStaffMemberToStore({ name: values.name.trim(), role: values.role.trim() });
            logAuditEvent('ADD_STAFF', `Added staff member "${values.name.trim()}"`, 'success', undefined, newStaff.id, undefined, values);
            toast({ title: "Staff Added", description: `"${values.name.trim()}" added.` });
        }
        handleCloseStaffFormDialogInternal();
    };

    const handleDeleteStaffConfirmation = (currentStaffId: string) => {
        setStaffToDeleteId(currentStaffId);
        setIsDeleteStaffAlertDialogOpen(true);
    };

    const executeDeleteStaff = () => {
        if (staffAboutToBeDeleted) {
            const oldStaffValue = { ...staffAboutToBeDeleted };
            deleteStaffMemberFromStore(staffAboutToBeDeleted.id);
            logAuditEvent('DELETE_STAFF', `Deleted staff member "${oldStaffValue.name}"`, 'success', undefined, oldStaffValue.id, oldStaffValue);
            toast({ title: "Staff Member Deleted", description: `"${oldStaffValue.name}" removed.`, variant: "destructive" });
            setIsDeleteStaffAlertDialogOpen(false);
            setStaffToDeleteId(null);
        }
    };

    return (
        <>
            <div className="flex items-center gap-4 mb-6">
                 <Button variant="outline" size="icon" className="h-7 w-7" asChild>
                    <Link href="/settings">
                        <ArrowLeft className="h-4 w-4" />
                        <span className="sr-only">Back to Settings</span>
                    </Link>
                </Button>
                <h1 className="text-3xl font-bold">Manage Staff Members</h1>
            </div>

            <Card className="mb-6 md:mb-8">
                <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4">
                    <div>
                        <CardTitle>Staff List</CardTitle>
                        <CardDescription>Add, edit, or remove staff members.</CardDescription>
                    </div>
                    <Button onClick={() => handleOpenStaffFormDialogInternal()} size="sm" className="w-full sm:w-auto mt-2 sm:mt-0"><PlusCircle className="mr-2 h-4 w-4"/>Add Staff Member</Button>
                </CardHeader>
                <CardContent>
                     <div className="max-h-[calc(100vh-20rem)] overflow-y-auto pr-1"> {/* Adjusted max height, added pr-1 for scrollbar space */}
                         <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Name</TableHead>
                                    <TableHead>Role</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {!isClient && staffMembers.length === 0 ? (
                                    Array(3).fill(null).map((_, index) => (
                                        <TableRow key={`skel-staff-${index}`}>
                                            <TableCell><Skeleton className="h-5 w-32 rounded-md" /></TableCell>
                                            <TableCell><Skeleton className="h-5 w-24 rounded-md" /></TableCell>
                                            <TableCell className="text-right space-x-1">
                                                <Skeleton className="h-8 w-8 rounded-md inline-block" />
                                                <Skeleton className="h-8 w-8 rounded-md inline-block" />
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : staffMembers.length > 0 ? (
                                    staffMembers.map((s) => (
                                        <TableRow key={s.id}>
                                            <TableCell className="font-medium truncate max-w-[150px] sm:max-w-xs md:max-w-sm">{s.name}</TableCell>
                                            <TableCell className="truncate max-w-[150px] sm:max-w-xs md:max-w-sm">{s.role}</TableCell>
                                            <TableCell className="text-right space-x-1">
                                                 <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleOpenStaffFormDialogInternal(s.id)} aria-label={`Edit ${s.name}`}>
                                                    <Edit className="h-4 w-4" />
                                                 </Button>
                                                 <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-8 w-8" onClick={() => handleDeleteStaffConfirmation(s.id)} aria-label={`Delete ${s.name}`}>
                                                      <Trash2 className="h-4 w-4" />
                                                 </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                     <TableRow><TableCell colSpan={3} className="text-center h-24">No staff members defined. Add one to get started.</TableCell></TableRow>
                                )}
                            </TableBody>
                        </Table>
                     </div>
                </CardContent>
            </Card>

            <Dialog open={isStaffFormDialogOpen} onOpenChange={(isOpen) => {if (!isOpen) handleCloseStaffFormDialogInternal();}}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{editingStaffId ? 'Edit Staff Member' : 'Add New Staff Member'}</DialogTitle>
                        <DialogDescription>
                            {editingStaffId && staffToEdit ? `Update details for ${staffToEdit.name}.` : 'Enter the details for the new staff member.'}
                        </DialogDescription>
                    </DialogHeader>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(handleStaffDialogSubmit)} className="grid gap-4 py-4">
                            <FormField
                                control={form.control}
                                name="name"
                                render={({ field }) => (
                                    <FormItem className="grid grid-cols-1 sm:grid-cols-4 items-center gap-x-4 gap-y-2">
                                        <FormLabel className="sm:text-right">Name *</FormLabel>
                                        <FormControl className="sm:col-span-3">
                                            <Input placeholder="e.g., John Doe" {...field} />
                                        </FormControl>
                                        <FormMessage className="sm:col-span-4 sm:text-right"/>
                                    </FormItem>
                                )}
                            />
                             <FormField
                                control={form.control}
                                name="role"
                                render={({ field }) => (
                                    <FormItem className="grid grid-cols-1 sm:grid-cols-4 items-center gap-x-4 gap-y-2">
                                        <FormLabel className="sm:text-right">Role *</FormLabel>
                                        <FormControl className="sm:col-span-3">
                                            <Input placeholder="e.g., Teacher, Administrator" {...field} />
                                        </FormControl>
                                        <FormMessage className="sm:col-span-4 sm:text-right"/>
                                    </FormItem>
                                )}
                            />
                            <DialogFooter>
                                <DialogClose asChild><Button type="button" variant="outline" onClick={handleCloseStaffFormDialogInternal}>Cancel</Button></DialogClose>
                                 <Button type="submit" disabled={form.formState.isSubmitting}>
                                  {form.formState.isSubmitting ? (editingStaffId ? 'Saving...' : 'Adding...') : (editingStaffId ? 'Save Changes' : 'Add Staff')}
                                </Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>

            {staffAboutToBeDeleted && (
                <AlertDialog open={isDeleteStaffAlertDialogOpen} onOpenChange={(isOpen) => {setIsDeleteStaffAlertDialogOpen(isOpen); if(!isOpen) setStaffToDeleteId(null);}}>
                    <AlertDialogContent>
                            <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Deleting staff member "{staffAboutToBeDeleted.name}" cannot be undone. This may affect historical records and current requisitions/issues.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel onClick={() => {setIsDeleteStaffAlertDialogOpen(false); setStaffToDeleteId(null);}}>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={executeDeleteStaff} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                Delete
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
        </>
    );
}

