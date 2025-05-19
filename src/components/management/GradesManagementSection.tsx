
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
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage, RHFFormProvider } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useSettingsStore, useUIDialogStore } from '@/lib/store';
import { gradeFormSchema, type GradeFormValues } from '@/lib/schemas';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import type { Grade } from '@prisma/client';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getDisplayValue } from '@/lib/utils';


export function GradesManagementSection() {
    const { toast } = useToast();
    const { 
        grades: storeGrades, 
        addGrade: addGradeToStore, 
        updateGrade: updateGradeInStore, 
        deleteGrade: deleteGradeFromStore, 
        deleteMultipleGrades, 
        getGradeById,
        fetchGrades, // Added fetchGrades
        isLoading,
        error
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
        defaultValues: { name: "", teacherInCharge: "", studentEnrollment: 0 },
    });

    React.useEffect(() => {
        setIsClient(true);
        fetchGrades(); // Fetch grades on mount
    }, [fetchGrades]);

    React.useEffect(() => {
        if (isAddGradeDialogOpen && !editingGradeId) {
             form.reset({ name: "", teacherInCharge: "", studentEnrollment: 0 });
        } else if (isEditGradeDialogOpen && gradeToEdit && editingGradeId === gradeToEdit.id) {
             form.reset({ 
                name: getDisplayValue(gradeToEdit.name), 
                teacherInCharge: getDisplayValue(gradeToEdit.teacherInCharge) || "",
                studentEnrollment: gradeToEdit.studentEnrollment || 0,
            });
        }
    }, [gradeToEdit, isAddGradeDialogOpen, isEditGradeDialogOpen, editingGradeId, form]);


    const handleOpenGradeFormDialogInternal = (gradeId?: string) => {
        if (gradeId) {
            openEditGradeDialog(gradeId);
        } else {
            form.reset({ name: "", teacherInCharge: "", studentEnrollment: 0 });
            openAddGradeDialog();
        }
    };

    const handleCloseGradeFormDialogInternal = () => {
        closeAddGradeDialog();
        closeEditGradeDialog();
        form.reset({ name: "", teacherInCharge: "", studentEnrollment: 0 });
    }

    const handleGradeDialogSubmit = async (values: GradeFormValues) => {
        const gradePayload = {
            name: values.name,
            teacherInCharge: values.teacherInCharge,
            studentEnrollment: values.studentEnrollment,
        };
        
        let result: Grade | null = null;
        let success = false;
        let message: string | undefined;

        if (editingGradeId && gradeToEdit) {
            success = await updateGradeInStore(editingGradeId, gradePayload); 
             if(success){
                result = getGradeById(editingGradeId);
                toast({ title: "Grade Updated", description: `"${getDisplayValue(result?.name)}" updated.` });
                handleCloseGradeFormDialogInternal();
            } else {
                message = useSettingsStore.getState().error || "Failed to update grade/class.";
                form.setError("name", {type: "manual", message });
                toast({ title: "Error", description: message, variant: "destructive"});
            }

        } else {
            result = await addGradeToStore(gradePayload);
            if(result){
                toast({ title: "Grade Added", description: `"${getDisplayValue(result.name)}" added.` });
                handleCloseGradeFormDialogInternal();
            } else {
                 message = useSettingsStore.getState().error || "Failed to add grade/class.";
                 form.setError("name", {type: "manual", message});
                 toast({ title: "Error", description: message, variant: "destructive"});
            }
        }
    };

    const handleDeleteGradeConfirmation = (currentGradeId: string) => {
        setGradeToDeleteId(currentGradeId);
        setIsDeleteGradeAlertDialogOpen(true);
    };

    const executeDeleteGrade = async () => {
        const gradeToDelete = gradeAboutToBeDeleted ? getGradeById(gradeAboutToBeDeleted.id) : null;
        if (gradeToDelete) {
            const displayGradeName = getDisplayValue(gradeToDelete.name);
            const success = await deleteGradeFromStore(gradeToDelete.id);
            if (success) {
                toast({ title: "Grade/Class Deleted", description: `"${displayGradeName}" removed.`, variant: "destructive" });
            } else {
                 toast({ title: "Error Deleting Grade", description: useSettingsStore.getState().error || "Failed to delete grade/class.", variant: "destructive" });
            }
            setIsDeleteGradeAlertDialogOpen(false);
            setGradeToDeleteId(null);
        }
    };

    const executeBatchDeleteGrades = async () => {
        const success = await deleteMultipleGrades(selectedGradeIds);
        if (success) {
            toast({ title: `${selectedGradeIds.length} Grade(s)/Class(es) Deleted`, description: "Selected grades/classes have been removed." });
        } else {
            toast({ title: "Batch Delete Error", description: useSettingsStore.getState().error || "Failed to delete some or all selected grades/classes.", variant: "destructive" });
        }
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
            .map(g => ({
                ...g,
                name: getDisplayValue(g.name),
                teacherInCharge: getDisplayValue(g.teacherInCharge),
                studentEnrollment: g.studentEnrollment, 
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
                <CardDescription>Manage school grades or classes and their student enrollment.</CardDescription>
            </CardHeader>
            <CardContent>
                 <div className="flex items-center justify-end gap-2 mb-4">
                    {selectedGradeIds.length > 0 && (
                        <Button variant="destructive" size="sm" onClick={() => setIsBatchDeleteGradeDialogOpen(true)} disabled={isLoading}>
                            <Trash2 className="mr-2 h-4 w-4"/> Delete Selected ({selectedGradeIds.length})
                        </Button>
                    )}
                    <Button onClick={() => handleOpenGradeFormDialogInternal()} size="sm" disabled={isLoading}><PlusCircle className="mr-2 h-4 w-4"/>Add Grade/Class</Button>
                </div>
                {error && <p className="text-sm text-destructive mb-2">Error: {error}</p>}
                 <ScrollArea className="h-[300px] sm:h-[350px] md:h-[400px] lg:h-[450px] xl:h-[500px] pr-1"> 
                     <Table>
                        <TableHeader><TableRow><TableHead padding="checkbox" className="w-[40px] sm:w-auto"><Checkbox checked={selectAllGradesCheckedState} onCheckedChange={handleSelectAllGrades} aria-label="Select all grades/classes" disabled={!isClient || displayGrades.length === 0 || isLoading}/></TableHead><TableHead>Name</TableHead><TableHead className="hidden sm:table-cell">Teacher In Charge</TableHead><TableHead className="hidden md:table-cell text-right">Enrollment</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                        <TableBody>
                            {isLoading && !isClient ? ( 
                                Array(3).fill(null).map((_, index) => (
                                    <TableRow key={`skel-grade-${index}`}><TableCell><Skeleton className="h-5 w-5 rounded-md"/></TableCell><TableCell><Skeleton className="h-5 w-32 rounded-md" /></TableCell><TableCell className="hidden sm:table-cell"><Skeleton className="h-5 w-32 rounded-md" /></TableCell><TableCell className="hidden md:table-cell text-right"><Skeleton className="h-5 w-16 rounded-md" /></TableCell><TableCell className="text-right space-x-1"><Skeleton className="h-8 w-8 rounded-md inline-block" /><Skeleton className="h-8 w-8 rounded-md inline-block" /></TableCell></TableRow>
                                ))
                            ) : displayGrades.length > 0 ? (
                                displayGrades.map((g) => (
                                    <TableRow key={g.id} data-state={selectedGradeIds.includes(g.id) ? "selected" : ""}><TableCell padding="checkbox"><Checkbox checked={selectedGradeIds.includes(g.id)} onCheckedChange={(checked) => handleSelectGrade(g.id, Boolean(checked))} aria-label={`Select grade/class ${g.name}`}/></TableCell><TableCell className="font-medium truncate max-w-[150px] sm:max-w-xs">{g.name}</TableCell><TableCell className="hidden sm:table-cell truncate max-w-[120px]">{g.teacherInCharge || '-'}</TableCell><TableCell className="hidden md:table-cell text-right">{g.studentEnrollment ?? '-'}</TableCell><TableCell className="text-right space-x-1"><Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleOpenGradeFormDialogInternal(g.id)} aria-label={`Edit ${g.name}`} disabled={isLoading}><Edit className="h-4 w-4" /></Button><Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-8 w-8" onClick={() => handleDeleteGradeConfirmation(g.id)} aria-label={`Delete ${g.name}`} disabled={isLoading}><Trash2 className="h-4 w-4" /></Button></TableCell></TableRow>
                                ))
                            ) : (
                                <TableRow><TableCell colSpan={5} className="text-center h-24">No grades or classes defined.</TableCell></TableRow>
                            )}
                        </TableBody>
                    </Table>
                </ScrollArea>
            </CardContent>
            <Dialog open={isAddGradeDialogOpen || isEditGradeDialogOpen} onOpenChange={(isOpen) => {if (!isOpen) handleCloseGradeFormDialogInternal(); }}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader><DialogTitle>{editingGradeId ? 'Edit Grade/Class' : 'Add New Grade/Class'}</DialogTitle><DialogDescription>{editingGradeId && gradeToEdit ? `Update details for ${getDisplayValue(gradeToEdit.name)}.` : 'Enter the details for the new grade or class.'}</DialogDescription></DialogHeader>
                    <RHFFormProvider {...form}>
                        <form onSubmit={form.handleSubmit(handleGradeDialogSubmit)} className="grid gap-4 py-4">
                             <FormField control={form.control} name="name" render={({ field }) => (<FormItem><FormLabel>Name *</FormLabel><FormControl><Input placeholder="e.g., Grade 6B, Art Class" {...field} /></FormControl><FormMessage /></FormItem>)} />
                             <FormField control={form.control} name="teacherInCharge" render={({ field }) => (<FormItem><FormLabel>Teacher In Charge</FormLabel><FormControl><Input placeholder="Optional: e.g., Ms. Davis" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} />
                             <FormField control={form.control} name="studentEnrollment" render={({ field }) => (<FormItem><FormLabel>Student Enrollment</FormLabel><FormControl><Input type="number" min="0" placeholder="Optional: e.g., 30" {...field} value={field.value ?? ''} onChange={e => field.onChange(parseInt(e.target.value, 10) || 0)} /></FormControl><FormMessage /></FormItem>)} />
                            <DialogFooter>
                                <DialogClose asChild><Button type="button" variant="outline" onClick={handleCloseGradeFormDialogInternal}>Cancel</Button></DialogClose>
                                <Button type="submit" disabled={form.formState.isSubmitting || isLoading}>{form.formState.isSubmitting || isLoading ? (editingGradeId ? 'Saving...' : 'Adding...') : (editingGradeId ? 'Save Changes' : 'Add Grade/Class')}</Button>
                            </DialogFooter>
                        </form>
                    </RHFFormProvider>
                </DialogContent>
            </Dialog>
            {gradeAboutToBeDeleted && (
                <AlertDialog open={isDeleteGradeAlertDialogOpen} onOpenChange={(isOpen) => {setIsDeleteGradeAlertDialogOpen(isOpen); if(!isOpen) setGradeToDeleteId(null);}}>
                    <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Are you sure?</AlertDialogTitle><AlertDialogDescription>Deleting grade/class "{getDisplayValue(gradeAboutToBeDeleted.name)}" cannot be undone.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel onClick={() => {setIsDeleteGradeAlertDialogOpen(false); setGradeToDeleteId(null);}}>Cancel</AlertDialogCancel><AlertDialogAction onClick={executeDeleteGrade} className="bg-destructive text-destructive-foreground hover:bg-destructive/90" disabled={isLoading}>Delete</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
                </AlertDialog>
            )}
            <AlertDialog open={isBatchDeleteGradeDialogOpen} onOpenChange={setIsBatchDeleteGradeDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader><AlertDialogTitle>Delete Selected Grades/Classes?</AlertDialogTitle><AlertDialogDescription>Are you sure you want to delete {selectedGradeIds.length} grade(s)/class(es)? This action cannot be undone.</AlertDialogDescription></AlertDialogHeader>
                    <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={executeBatchDeleteGrades} className="bg-destructive text-destructive-foreground hover:bg-destructive/90" disabled={isLoading}>Delete Grades</AlertDialogAction></AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </Card>
    );
}
