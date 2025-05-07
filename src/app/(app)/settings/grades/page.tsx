
'use client';

import * as React from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { useToast } from "@/hooks/use-toast";
import { useSettingsStore, useUIStore } from '@/lib/store';
import type { Grade } from '@/lib/types';

export default function GradesSettingsPage() {
    const { toast } = useToast();
    const { grades, addGrade, updateGrade, deleteGrade, getGradeById } = useSettingsStore();
    const uiStore = useUIStore();

    const [gradeName, setGradeName] = React.useState('');
    
    const gradeToEdit = uiStore.editingGradeId ? getGradeById(uiStore.editingGradeId) : null;
    const gradeAboutToBeDeleted = uiStore.gradeToDeleteId ? getGradeById(uiStore.gradeToDeleteId) : null;

    React.useEffect(() => {
        if (gradeToEdit && uiStore.gradeFormDialogMode === 'edit') {
            setGradeName(gradeToEdit.name);
        } else {
            setGradeName(''); // Reset for 'add' mode or if no grade is being edited
        }
    }, [gradeToEdit, uiStore.gradeFormDialogMode]);

    const handleGradeDialogSubmit = () => {
        if (!gradeName.trim()) {
            toast({ title: "Invalid Input", description: "Grade name cannot be empty.", variant: "destructive" });
            return;
        }
        if (uiStore.gradeFormDialogMode === 'edit' && gradeToEdit) {
            updateGrade({ ...gradeToEdit, name: gradeName.trim() });
            toast({ title: "Grade Updated", description: `"${gradeName.trim()}" updated.` });
        } else {
            addGrade({ name: gradeName.trim() });
            toast({ title: "Grade Added", description: `"${gradeName.trim()}" added.` });
        }
        uiStore.closeGradeFormDialog();
    };

    const handleDeleteGradeConfirmation = (gradeId: string) => {
        uiStore.openDeleteGradeAlertDialog(gradeId);
    };

    const executeDeleteGrade = () => {
        if (gradeAboutToBeDeleted) {
            deleteGrade(gradeAboutToBeDeleted.id);
            toast({ title: "Grade/Class Deleted", description: `"${gradeAboutToBeDeleted.name}" removed.`, variant: "destructive" });
            uiStore.closeDeleteGradeAlertDialog();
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

            <Card>
                <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4">
                    <div>
                        <CardTitle>Grade/Class List</CardTitle>
                        <CardDescription>Add, edit, or remove grades or classes.</CardDescription>
                    </div>
                     <Button onClick={() => uiStore.openGradeFormDialog('add')} size="sm"><PlusCircle className="mr-2 h-4 w-4"/>Add Grade/Class</Button>
                </CardHeader>
                <CardContent>
                    <div className="max-h-[60vh] overflow-y-auto">
                         <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Name</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {grades.length > 0 ? (
                                    grades.map((g) => (
                                        <TableRow key={g.id}>
                                            <TableCell className="font-medium">{g.name}</TableCell>
                                            <TableCell className="text-right space-x-1">
                                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => uiStore.openGradeFormDialog('edit', g.id)} aria-label={`Edit ${g.name}`}>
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

            <Dialog open={uiStore.isGradeFormDialogOpen} onOpenChange={(isOpen) => isOpen ? uiStore.openGradeFormDialog(uiStore.gradeFormDialogMode, uiStore.editingGradeId || undefined) : uiStore.closeGradeFormDialog()}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{uiStore.gradeFormDialogMode === 'edit' ? 'Edit Grade/Class' : 'Add New Grade/Class'}</DialogTitle>
                        <DialogDescription>
                             {uiStore.gradeFormDialogMode === 'edit' && gradeToEdit ? `Update details for ${gradeToEdit.name}.` : 'Enter the name for the new grade or class.'}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="grade-name" className="text-right">Name *</Label>
                            <Input id="grade-name" value={gradeName} onChange={(e) => setGradeName(e.target.value)} className="col-span-3" placeholder="e.g., Grade 6B, Art Class" />
                        </div>
                    </div>
                    <DialogFooter>
                        <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                        <Button onClick={handleGradeDialogSubmit}>{uiStore.gradeFormDialogMode === 'edit' ? 'Save Changes' : 'Add Grade'}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {gradeAboutToBeDeleted && (
                <AlertDialog open={uiStore.isDeleteGradeAlertDialogOpen} onOpenChange={(isOpen) => isOpen ? uiStore.openDeleteGradeAlertDialog(uiStore.gradeToDeleteId!) : uiStore.closeDeleteGradeAlertDialog()}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Deleting grade/class "{gradeAboutToBeDeleted.name}" cannot be undone. This may affect historical records.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel onClick={() => uiStore.closeDeleteGradeAlertDialog()}>Cancel</AlertDialogCancel>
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
