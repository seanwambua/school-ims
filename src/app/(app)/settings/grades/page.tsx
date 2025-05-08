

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
import type { Grade } from '@/lib/types';
import { gradeFormSchema, type GradeFormValues } from '@/lib/schemas';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from "react-hook-form";
import { Skeleton } from '@/components/ui/skeleton';
import { logAuditEvent } from '@/lib/audit-logger';


export default function GradesSettingsPage() {
    const { toast } = useToast();
    const { grades, addGrade: addGradeToStore, updateGrade: updateGradeInStore, deleteGrade: deleteGradeFromStore, getGradeById } = useSettingsStore();
    const {
        isAddLocationDialogOpen: isGradeFormDialogOpen, 
        openAddLocationDialog: openGradeFormDialog,
        closeAddLocationDialog: closeGradeFormDialog,
        editingLocationId: editingGradeId, 
        openEditLocationDialog: openEditGradeDialog,
    } = useUIDialogStore(); 

    const [isClient, setIsClient] = React.useState(false);
    
    const [isDeleteGradeAlertDialogOpen, setIsDeleteGradeAlertDialogOpen] = React.useState(false);
    const [gradeToDeleteId, setGradeToDeleteId] = React.useState<string | null>(null);
    
    const gradeToEdit = editingGradeId ? getGradeById(editingGradeId) : null;
    const gradeAboutToBeDeleted = gradeToDeleteId ? getGradeById(gradeToDeleteId) : null;

    const form = useForm<GradeFormValues>({
        resolver: zodResolver(gradeFormSchema),
        defaultValues: { name: "" },
    });

    React.useEffect(() => {
        setIsClient(true);
        logAuditEvent('VIEW_GRADE_SETTINGS_PAGE', 'User viewed grade/class management page.');
    }, []);

    React.useEffect(() => {
        if (gradeToEdit && isGradeFormDialogOpen && editingGradeId === gradeToEdit.id) {
            form.reset({ name: gradeToEdit.name });
        } else if (!isGradeFormDialogOpen) {
             form.reset({ name: "" });
        }
    }, [gradeToEdit, isGradeFormDialogOpen, editingGradeId, form]);

    const handleOpenGradeFormDialogInternal = (gradeId?: string) => {
        if (gradeId) {
            openEditGradeDialog(gradeId); 
        } else {
            form.reset({ name: "" }); 
            openGradeFormDialog(); 
        }
    };

    const handleCloseGradeFormDialogInternal = () => {
        closeGradeFormDialog(); // This resets both isAddLocationDialogOpen and editingLocationId
    }

    const handleGradeDialogSubmit = (values: GradeFormValues) => {
        if (editingGradeId && gradeToEdit) {
            const oldValues = { ...gradeToEdit };
            updateGradeInStore(editingGradeId, { name: values.name.trim() });
            logAuditEvent('UPDATE_GRADE', `Updated grade/class from "${oldValues.name}" to "${values.name.trim()}" (ID: ${editingGradeId})`, 'success', undefined, editingGradeId, oldValues, values);
            toast({ title: "Grade Updated", description: `"${values.name.trim()}" updated.` });
        } else {
            const newGrade = addGradeToStore({ name: values.name.trim() });
            logAuditEvent('ADD_GRADE', `Added grade/class "${values.name.trim()}"`, 'success', undefined, newGrade.id, undefined, values);
            toast({ title: "Grade Added", description: `"${values.name.trim()}" added.` });
        }
        handleCloseGradeFormDialogInternal();
    };

    const handleDeleteGradeConfirmation = (currentGradeId: string) => {
        setGradeToDeleteId(currentGradeId);
        setIsDeleteGradeAlertDialogOpen(true);
    };

    const executeDeleteGrade = () => {
        if (gradeAboutToBeDeleted) {
            const oldGradeValue = { ...gradeAboutToBeDeleted };
            deleteGradeFromStore(gradeAboutToBeDeleted.id);
            logAuditEvent('DELETE_GRADE', `Deleted grade/class "${oldGradeValue.name}"`, 'success', undefined, oldGradeValue.id, oldGradeValue);
            toast({ title: "Grade/Class Deleted", description: `"${oldGradeValue.name}" removed.`, variant: "destructive" });
            setIsDeleteGradeAlertDialogOpen(false);
            setGradeToDeleteId(null);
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
                <h1 className="text-3xl font-bold">Manage Grades/Classes</h1>
            </div>

            <Card className="mb-6 md:mb-8">
                <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4">
                    <div>
                        <CardTitle>Grade/Class List</CardTitle>
                        <CardDescription>Add, edit, or remove grades or classes.</CardDescription>
                    </div>
                     <Button onClick={() => handleOpenGradeFormDialogInternal()} size="sm" className="w-full sm:w-auto mt-2 sm:mt-0"><PlusCircle className="mr-2 h-4 w-4"/>Add Grade/Class</Button>
                </CardHeader>
                <CardContent>
                    <div className="max-h-[calc(100vh-20rem)] overflow-y-auto pr-1"> {/* Adjusted max height, added pr-1 for scrollbar space */}
                         <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Name</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {!isClient && grades.length === 0 ? (
                                    Array(3).fill(null).map((_, index) => (
                                        <TableRow key={`skel-grade-${index}`}>
                                            <TableCell><Skeleton className="h-5 w-32 rounded-md" /></TableCell>
                                            <TableCell className="text-right space-x-1">
                                                <Skeleton className="h-8 w-8 rounded-md inline-block" />
                                                <Skeleton className="h-8 w-8 rounded-md inline-block" />
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : grades.length > 0 ? (
                                    grades.map((g) => (
                                        <TableRow key={g.id}>
                                            <TableCell className="font-medium truncate max-w-xs sm:max-w-sm md:max-w-md">{g.name}</TableCell>
                                            <TableCell className="text-right space-x-1">
                                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleOpenGradeFormDialogInternal(g.id)} aria-label={`Edit ${g.name}`}>
                                                    <Edit className="h-4 w-4" />
                                                </Button>
                                                <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-8 w-8" onClick={() => handleDeleteGradeConfirmation(g.id)} aria-label={`Delete ${g.name}`}>
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow><TableCell colSpan={2} className="text-center h-24">No grades or classes defined. Add one to get started.</TableCell></TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

            <Dialog open={isGradeFormDialogOpen} onOpenChange={(isOpen) => {if (!isOpen) handleCloseGradeFormDialogInternal(); }}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{editingGradeId ? 'Edit Grade/Class' : 'Add New Grade/Class'}</DialogTitle>
                        <DialogDescription>
                             {editingGradeId && gradeToEdit ? `Update details for ${gradeToEdit.name}.` : 'Enter the name for the new grade or class.'}
                        </DialogDescription>
                    </DialogHeader>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(handleGradeDialogSubmit)} className="grid gap-4 py-4">
                             <FormField
                                control={form.control}
                                name="name"
                                render={({ field }) => (
                                    <FormItem className="grid grid-cols-1 sm:grid-cols-4 items-center gap-x-4 gap-y-2">
                                        <FormLabel className="sm:text-right">Name *</FormLabel>
                                        <FormControl className="sm:col-span-3">
                                            <Input placeholder="e.g., Grade 6B, Art Class" {...field} />
                                        </FormControl>
                                        <FormMessage className="sm:col-span-4 sm:text-right" />
                                    </FormItem>
                                )}
                            />
                            <DialogFooter>
                                <DialogClose asChild><Button type="button" variant="outline" onClick={handleCloseGradeFormDialogInternal}>Cancel</Button></DialogClose>
                                <Button type="submit" disabled={form.formState.isSubmitting}>
                                  {form.formState.isSubmitting ? (editingGradeId ? 'Saving...' : 'Adding...') : (editingGradeId ? 'Save Changes' : 'Add Grade')}
                                </Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>

            {gradeAboutToBeDeleted && (
                <AlertDialog open={isDeleteGradeAlertDialogOpen} onOpenChange={(isOpen) => {setIsDeleteGradeAlertDialogOpen(isOpen); if(!isOpen) setGradeToDeleteId(null);}}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Deleting grade/class "{gradeAboutToBeDeleted.name}" cannot be undone. This may affect historical records and current requisitions/issues.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel onClick={() => {setIsDeleteGradeAlertDialogOpen(false); setGradeToDeleteId(null);}}>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={executeDeleteGrade} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                Delete
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
        </>
    );
}

