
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
import { gradeFormSchema, type GradeFormValues } from '@/lib/schemas';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Skeleton } from '@/components/ui/skeleton';
// import { logAuditEvent, useCurrentUserIdentity } from '@/lib/audit-logger'; // Audit logging disabled
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import type { Grade } from '@/lib/types';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getDisplayValue, prepareOptionalValueForStorage, prepareValueForStorage } from '@/lib/utils';


export function GradesManagementSection() {
    const { toast } = useToast();
    // const currentUser = useCurrentUserIdentity(); // Audit logging disabled
    const { 
        grades: storeGrades, 
        addGrade: addGradeToStore, 
        updateGrade: updateGradeInStore, 
        deleteGrade: deleteGradeFromStore, 
        deleteMultipleGrades, 
        getGradeById 
    } = useSettingsStore();
    
    const {
        isAddGradeDialogOpen, openAddGradeDialog, closeAddGradeDialog,
        isEditGradeDialogOpen, editingGradeId, openEditGradeDialog, closeEditGradeDialog,
    } = useUIDialogStore();

    const [isClient, setIsClient] = React.useState(false);
    const [isDeleteGradeAlertDialogOpen, setIsDeleteGradeAlertDialogOpen] = React.useState(false);
    const [gradeToDeleteId, setGradeToDeleteId] = React.useState<string | null>(null);
    const [selectedGradeIds, setSelectedGradeIds] = React.useState<string[]>([]);
    const [isBatchDeleteGradeDialogOpen, setIsBatchDeleteGradeDialogOpen] = React.useState(false);

    const gradeToEdit = editingGradeId ? getGradeById(editingGradeId) : null;
    const gradeAboutToBeDeleted = gradeToDeleteId ? getGradeById(gradeToDeleteId) : null;

    const form = useForm<GradeFormValues>({
        resolver: zodResolver(gradeFormSchema),
        defaultValues: { name: "", teacherInCharge: "" },
    });

    React.useEffect(() => setIsClient(true), []);

    React.useEffect(() => {
        if (isAddGradeDialogOpen && !editingGradeId) {
             form.reset({ name: "", teacherInCharge: "" });
        } else if (isEditGradeDialogOpen && gradeToEdit && editingGradeId === gradeToEdit.id) {
             form.reset({ 
                name: getDisplayValue(gradeToEdit.name), // Decrypt for form
                teacherInCharge: getDisplayValue(gradeToEdit.teacherInCharge) || "" // Decrypt
            });
        }
    }, [gradeToEdit, isAddGradeDialogOpen, isEditGradeDialogOpen, editingGradeId, form]);


    const handleOpenGradeFormDialogInternal = (gradeId?: string) => {
        if (gradeId) {
            openEditGradeDialog(gradeId);
        } else {
            form.reset({ name: "", teacherInCharge: "" });
            openAddGradeDialog();
        }
    };

    const handleCloseGradeFormDialogInternal = () => {
        closeAddGradeDialog();
        closeEditGradeDialog();
        form.reset({ name: "", teacherInCharge: "" });
    }

    const handleGradeDialogSubmit = (values: GradeFormValues) => {
        // Values from form are plain text
        const gradePayload = {
            name: values.name,
            teacherInCharge: values.teacherInCharge,
        };
        
        if (editingGradeId && gradeToEdit) {
            const oldValuesDisplay = { // For logging
                name: getDisplayValue(gradeToEdit.name),
                teacherInCharge: getDisplayValue(gradeToEdit.teacherInCharge),
            };
            const result = updateGradeInStore(editingGradeId, gradePayload); // Store action handles encryption
             if(result.success && result.data){
                // logAuditEvent({action: 'UPDATE_GRADE', details: `Updated grade/class from "${oldValuesDisplay.name}" to "${values.name}" (ID: ${editingGradeId})`, status: 'success', userContext: currentUser, targetId: editingGradeId, previousState: oldValuesDisplay, newState: values}); // Audit logging disabled
                toast({ title: "Grade Updated", description: `"${values.name}" updated.` });
                handleCloseGradeFormDialogInternal();
            } else {
                form.setError("name", {type: "manual", message: result.message || "Failed to update grade/class."});
                toast({ title: "Error", description: result.message || "Failed to update grade/class.", variant: "destructive"});
            }

        } else {
            const result = addGradeToStore(gradePayload); // Store action handles encryption
            if(result.success && result.data){
                // logAuditEvent({action: 'ADD_GRADE', details: `Added grade/class "${values.name}"`, status: 'success', userContext: currentUser, targetId: result.data.id, newState: values}); // Audit logging disabled
                toast({ title: "Grade Added", description: `"${values.name}" added.` });
                handleCloseGradeFormDialogInternal();
            } else {
                 form.setError("name", {type: "manual", message: result.message || "Failed to add grade/class."});
                 toast({ title: "Error", description: result.message || "Failed to add grade/class.", variant: "destructive"});
            }
        }
    };

    const handleDeleteGradeConfirmation = (currentGradeId: string) => {
        setGradeToDeleteId(currentGradeId);
        setIsDeleteGradeAlertDialogOpen(true);
    };

    const executeDeleteGrade = () => {
        const gradeToDelete = gradeAboutToBeDeleted ? getGradeById(gradeAboutToBeDeleted.id) : null;
        if (gradeToDelete) {
            const displayGradeName = getDisplayValue(gradeToDelete.name);
            deleteGradeFromStore(gradeToDelete.id);
            // logAuditEvent({action: 'DELETE_GRADE', details: `Deleted grade/class "${displayGradeName}"`, status: 'success', userContext: currentUser, targetId: gradeToDelete.id, previousState: {name: displayGradeName}}); // Audit logging disabled
            toast({ title: "Grade/Class Deleted", description: `"${displayGradeName}" removed.`, variant: "destructive" });
            setIsDeleteGradeAlertDialogOpen(false);
            setGradeToDeleteId(null);
        }
    };

    const executeBatchDeleteGrades = () => {
        const gradesToDeleteDetails = selectedGradeIds
            .map(id => getGradeById(id))
            .filter(Boolean)
            .map(g => ({ id: g!.id, name: getDisplayValue(g!.name) })); // Get display names for logging

        deleteMultipleGrades(selectedGradeIds);
        // logAuditEvent({action: 'BATCH_DELETE_GRADES', details: `Deleted ${selectedGradeIds.length} grades/classes. IDs: ${selectedGradeIds.join(', ')}`, status: 'success', userContext: currentUser, previousState: gradesToDeleteDetails}); // Audit logging disabled
        toast({ title: `${selectedGradeIds.length} Grade(s)/Class(es) Deleted`, description: "Selected grades/classes have been removed." });
        setIsBatchDeleteGradeDialogOpen(false);
        setSelectedGradeIds([]);
    };
    
    const handleSelectAllGrades = (checked: boolean | 'indeterminate') => {
      setSelectedGradeIds(checked === true ? displayGrades.map(g => g.id) : []);
    };
    const handleSelectGrade = (gradeId: string, checked: boolean) => {
      setSelectedGradeIds(checked ? [...selectedGradeIds, gradeId] : selectedGradeIds.filter(id => id !== gradeId));
    };
    
    const displayGrades = React.useMemo(() => {
        if (!isClient) return [];
        return storeGrades
            .filter(g => g && typeof g.id === 'string' && g.id.trim() !== "" && typeof g.name === 'string' && g.name.trim() !== "")
            .map(g => ({
                ...g,
                name: getDisplayValue(g.name),
                teacherInCharge: getDisplayValue(g.teacherInCharge),
            }));
    }, [isClient, storeGrades]);

    const isSelectAllGradesIndeterminate = selectedGradeIds.length > 0 && selectedGradeIds.length < displayGrades.length;
    const isSelectAllGradesChecked = displayGrades.length > 0 && selectedGradeIds.length === displayGrades.length;
    let selectAllGradesCheckedState: boolean | 'indeterminate' = false;
    if (isClient && displayGrades.length > 0) {
        if (isSelectAllGradesIndeterminate) selectAllGradesCheckedState = 'indeterminate';
        else if (isSelectAllGradesChecked) selectAllGradesCheckedState = true;
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Grades/Classes</CardTitle>
                <CardDescription>Manage school grades or classes.</CardDescription>
            </CardHeader>
            <CardContent>
                 <div className="flex items-center justify-end gap-2 mb-4">
                    {selectedGradeIds.length > 0 && (
                        <Button variant="destructive" size="sm" onClick={() => setIsBatchDeleteGradeDialogOpen(true)}>
                            <Trash2 className="mr-2 h-4 w-4"/> Delete Selected ({selectedGradeIds.length})
                        </Button>
                    )}
                    <Button onClick={() => handleOpenGradeFormDialogInternal()} size="sm"><PlusCircle className="mr-2 h-4 w-4"/>Add Grade/Class</Button>
                </div>
                 <ScrollArea className="h-[300px] sm:h-[350px] md:h-[400px] lg:h-[450px] xl:h-[500px] pr-1"> 
                     <Table>
                        <TableHeader><TableRow><TableHead padding="checkbox" className="w-[40px] sm:w-auto"><Checkbox checked={selectAllGradesCheckedState} onCheckedChange={handleSelectAllGrades} aria-label="Select all grades/classes" disabled={!isClient || displayGrades.length === 0}/></TableHead><TableHead>Name</TableHead><TableHead className="hidden sm:table-cell">Teacher In Charge</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                        <TableBody>
                            {!isClient && displayGrades.length === 0 ? ( // Show skeletons if not client or no grades for display yet
                                Array(3).fill(null).map((_, index) => (
                                    <TableRow key={`skel-grade-${index}`}><TableCell><Skeleton className="h-5 w-5 rounded-md"/></TableCell><TableCell><Skeleton className="h-5 w-32 rounded-md" /></TableCell><TableCell className="hidden sm:table-cell"><Skeleton className="h-5 w-32 rounded-md" /></TableCell><TableCell className="text-right space-x-1"><Skeleton className="h-8 w-8 rounded-md inline-block" /><Skeleton className="h-8 w-8 rounded-md inline-block" /></TableCell></TableRow>
                                ))
                            ) : displayGrades.length > 0 ? (
                                displayGrades.map((g) => (
                                    <TableRow key={g.id} data-state={selectedGradeIds.includes(g.id) ? "selected" : ""}><TableCell padding="checkbox"><Checkbox checked={selectedGradeIds.includes(g.id)} onCheckedChange={(checked) => handleSelectGrade(g.id, Boolean(checked))} aria-label={`Select grade/class ${g.name}`}/></TableCell><TableCell className="font-medium truncate max-w-[150px] sm:max-w-xs">{g.name}</TableCell><TableCell className="hidden sm:table-cell truncate max-w-[120px]">{g.teacherInCharge || '-'}</TableCell><TableCell className="text-right space-x-1"><Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleOpenGradeFormDialogInternal(g.id)} aria-label={`Edit ${g.name}`}><Edit className="h-4 w-4" /></Button><Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-8 w-8" onClick={() => handleDeleteGradeConfirmation(g.id)} aria-label={`Delete ${g.name}`}><Trash2 className="h-4 w-4" /></Button></TableCell></TableRow>
                                ))
                            ) : (
                                <TableRow><TableCell colSpan={4} className="text-center h-24">No grades or classes defined.</TableCell></TableRow>
                            )}
                        </TableBody>
                    </Table>
                </ScrollArea>
            </CardContent>
            <Dialog open={isAddGradeDialogOpen || isEditGradeDialogOpen} onOpenChange={(isOpen) => {if (!isOpen) handleCloseGradeFormDialogInternal(); }}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader><DialogTitle>{editingGradeId ? 'Edit Grade/Class' : 'Add New Grade/Class'}</DialogTitle><DialogDescription>{editingGradeId && gradeToEdit ? `Update details for ${getDisplayValue(gradeToEdit.name)}.` : 'Enter the name for the new grade or class.'}</DialogDescription></DialogHeader>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(handleGradeDialogSubmit)} className="grid gap-4 py-4">
                             <FormField control={form.control} name="name" render={({ field }) => (<FormItem><FormLabel>Name *</FormLabel><FormControl><Input placeholder="e.g., Grade 6B, Art Class" {...field} /></FormControl><FormMessage /></FormItem>)} />
                             <FormField control={form.control} name="teacherInCharge" render={({ field }) => (<FormItem><FormLabel>Teacher In Charge</FormLabel><FormControl><Input placeholder="Optional: e.g., Ms. Davis" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} />
                            <DialogFooter>
                                <DialogClose asChild><Button type="button" variant="outline" onClick={handleCloseGradeFormDialogInternal}>Cancel</Button></DialogClose>
                                <Button type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? (editingGradeId ? 'Saving...' : 'Adding...') : (editingGradeId ? 'Save Changes' : 'Add Grade/Class')}</Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>
            {gradeAboutToBeDeleted && (
                <AlertDialog open={isDeleteGradeAlertDialogOpen} onOpenChange={(isOpen) => {setIsDeleteGradeAlertDialogOpen(isOpen); if(!isOpen) setGradeToDeleteId(null);}}>
                    <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Are you sure?</AlertDialogTitle><AlertDialogDescription>Deleting grade/class "{getDisplayValue(gradeAboutToBeDeleted.name)}" cannot be undone.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel onClick={() => {setIsDeleteGradeAlertDialogOpen(false); setGradeToDeleteId(null);}}>Cancel</AlertDialogCancel><AlertDialogAction onClick={executeDeleteGrade} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
                </AlertDialog>
            )}
            <AlertDialog open={isBatchDeleteGradeDialogOpen} onOpenChange={setIsBatchDeleteGradeDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader><AlertDialogTitle>Delete Selected Grades/Classes?</AlertDialogTitle><AlertDialogDescription>Are you sure you want to delete {selectedGradeIds.length} grade(s)/class(es)? This action cannot be undone.</AlertDialogDescription></AlertDialogHeader>
                    <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={executeBatchDeleteGrades} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete Grades</AlertDialogAction></AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </Card>
    );
}

