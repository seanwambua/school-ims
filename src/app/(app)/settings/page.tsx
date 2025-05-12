
'use client';

import * as React from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PlusCircle, Trash2, Edit, Users, BookOpen, Cog } from "lucide-react";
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useSettingsStore, useUIDialogStore } from '@/lib/store';
import { simpleNameSchema, staffFormSchema, type StaffFormValues, gradeFormSchema, type GradeFormValues } from '@/lib/schemas';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Skeleton } from '@/components/ui/skeleton';
import { logAuditEvent } from '@/lib/audit-logger';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { StaffMember, Grade } from '@/lib/types';
import { cn } from '@/lib/utils';

type SettingType = 'category' | 'unit' | 'supplier';
type SimpleNameFormValues = z.infer<ReturnType<typeof simpleNameSchema>>;

interface EditableNameListProps {
  title: string;
  description: string;
  itemType: SettingType;
  items: string[];
  onAdd: (name: string, type: SettingType) => { success: boolean, message?: string };
  onUpdate: (oldName: string, newName: string, type: SettingType) => { success: boolean, message?: string };
  onDelete: (name: string, type: SettingType) => void;
  isLoading: boolean;
}

const EditableNameList: React.FC<EditableNameListProps> = ({
  title,
  description,
  itemType,
  items,
  onAdd,
  onUpdate,
  onDelete,
  isLoading,
}) => {
  const { toast } = useToast();
  const {
    isAddItemDialogOpen: isFormDialogOpen,
    openAddItemDialog: openFormDialog,
    closeAddItemDialog: closeFormDialog,
    editingItemId: currentEditingName,
    openEditItemDialog: openEditDialog,
  } = useUIDialogStore();

  const [dialogMode, setDialogMode] = React.useState<'add' | 'edit' | null>(null);
  const [activeDialogType, setActiveDialogType] = React.useState<SettingType | null>(null);

  const [alertOpen, setAlertOpen] = React.useState(false);
  const [nameToDelete, setNameToDelete] = React.useState<string | null>(null);

  const form = useForm<SimpleNameFormValues>({
    resolver: zodResolver(simpleNameSchema(itemType)),
    defaultValues: { name: "" },
  });

  React.useEffect(() => {
    if (activeDialogType === itemType) {
      if (dialogMode === 'edit' && currentEditingName) {
        form.reset({ name: currentEditingName });
      } else if (dialogMode === 'add') {
        form.reset({ name: "" });
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dialogMode, currentEditingName, activeDialogType, itemType, form.reset]);

  const handleOpenDialog = (name?: string) => {
    setActiveDialogType(itemType);
    if (name) {
      setDialogMode('edit');
      openEditDialog(name);
    } else {
      setDialogMode('add');
      openFormDialog();
    }
  };

  const handleCloseDialog = () => {
    setDialogMode(null);
    setActiveDialogType(null);
    closeFormDialog();
  };

  const handleSubmit = (values: SimpleNameFormValues) => {
    let result: { success: boolean, message?: string } | undefined;
    const trimmedName = values.name.trim();
    if (dialogMode === 'edit' && currentEditingName) {
      result = onUpdate(currentEditingName, trimmedName, itemType);
      logAuditEvent(`UPDATE_${itemType.toUpperCase()}` as any, `Updated ${itemType} from "${currentEditingName}" to "${trimmedName}"`, result?.success ? 'success' : 'failure', undefined, undefined, {oldName: currentEditingName}, {newName: trimmedName});
    } else if (dialogMode === 'add') {
      result = onAdd(trimmedName, itemType);
      logAuditEvent(`ADD_${itemType.toUpperCase()}` as any, `Added ${itemType} "${trimmedName}"`, result?.success ? 'success' : 'failure', undefined, undefined, undefined, {name: trimmedName});
    }

    if (result?.success) {
      toast({ title: `${itemType.charAt(0).toUpperCase() + itemType.slice(1)} ${dialogMode === 'edit' ? 'Updated' : 'Added'}`, description: result.message || `"${trimmedName}" processed.` });
      handleCloseDialog();
    } else {
      form.setError("name", {type: "manual", message: result?.message || "An unknown error occurred."})
      toast({ title: "Error", description: result?.message || "An unknown error occurred.", variant: "destructive" });
    }
  };

  const openDeleteConfirmation = (name: string) => {
    setNameToDelete(name);
    setAlertOpen(true);
  };

  const closeDeleteConfirmation = () => {
    setAlertOpen(false);
    setNameToDelete(null);
  };

  const executeDelete = () => {
    if (nameToDelete) {
      onDelete(nameToDelete, itemType);
      logAuditEvent(`DELETE_${itemType.toUpperCase()}` as any, `Deleted ${itemType} "${nameToDelete}"`, 'success', undefined, undefined, {name: nameToDelete});
      toast({ title: `${itemType.charAt(0).toUpperCase() + itemType.slice(1)} Deleted`, description: `"${nameToDelete}" removed.`, variant: "destructive" });
    }
    closeDeleteConfirmation();
  };

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between pb-4">
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <Button onClick={() => handleOpenDialog()} size="sm">
          <PlusCircle className="mr-2 h-4 w-4" />Add
        </Button>
      </CardHeader>
      <CardContent className="space-y-2 flex-grow overflow-y-auto pr-1 max-h-[200px] sm:max-h-[250px] md:max-h-[300px]">
        {isLoading ? (
          Array(3).fill(null).map((_, index) => (
            <div key={`skel-${itemType}-${index}`} className="flex items-center justify-between p-2 border rounded-md bg-muted/50">
              <Skeleton className="h-5 w-2/3 rounded-md" />
              <div className="space-x-1">
                <Skeleton className="h-8 w-8 rounded-md" />
                <Skeleton className="h-8 w-8 rounded-md" />
              </div>
            </div>
          ))
        ) : items.filter(item => typeof item === 'string' && item.trim() !== "").length > 0 ? items.filter(item => typeof item === 'string' && item.trim() !== "").map((item) => (
          <div key={item} className="flex items-center justify-between p-2 border rounded-md bg-muted/50">
            <span className="truncate pr-2 max-w-[calc(100%-6rem)] sm:max-w-[calc(100%-7rem)]">{item}</span>
            <div className="space-x-1 shrink-0">
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleOpenDialog(item)} aria-label={`Edit ${item}`}>
                <Edit className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-8 w-8" onClick={() => openDeleteConfirmation(item)} aria-label={`Delete ${item}`}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )) : <p className="text-sm text-muted-foreground text-center py-4">No {itemType}s defined. Add one to get started.</p>}
      </CardContent>

      {activeDialogType === itemType && (
        <Dialog open={isFormDialogOpen && dialogMode !== null} onOpenChange={(isOpen) => { if (!isOpen) handleCloseDialog(); }}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>{dialogMode === 'edit' ? 'Edit' : 'Add New'} {itemType.charAt(0).toUpperCase() + itemType.slice(1)}</DialogTitle>
              <DialogDescription>
                {dialogMode === 'edit' && currentEditingName ? `Update the name for "${currentEditingName}".` : `Enter the name for the new ${itemType}.`}
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleSubmit)} className="grid gap-4 py-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel htmlFor={`${itemType}-name`} className="sr-only">{itemType} Name</FormLabel>
                      <FormControl>
                        <Input id={`${itemType}-name`} placeholder={`e.g., ${itemType === 'category' ? 'Stationery' : itemType === 'unit' ? 'Packets' : 'School Supplies Co.'}`} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <DialogClose asChild><Button type="button" variant="outline" onClick={handleCloseDialog}>Cancel</Button></DialogClose>
                  <Button type="submit" disabled={form.formState.isSubmitting}>
                    {form.formState.isSubmitting ? (dialogMode === 'edit' ? 'Saving...' : `Adding ${itemType}...`) : (dialogMode === 'edit' ? 'Save Changes' : `Add ${itemType}`)}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      )}

      {nameToDelete && (
        <AlertDialog open={alertOpen} onOpenChange={(isOpen) => { if (!isOpen) closeDeleteConfirmation(); else setAlertOpen(true); }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                Deleting {itemType} "{nameToDelete}" might affect existing records. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={closeDeleteConfirmation}>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={executeDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </Card>
  );
};

const StaffManagementPopoverContent: React.FC = () => {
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

    React.useEffect(() => setIsClient(true), []);

    React.useEffect(() => {
        if (isStaffFormDialogOpen) { 
            if (staffToEdit && editingStaffId === staffToEdit.id) {
                form.reset({ name: staffToEdit.name, role: staffToEdit.role });
            } else if (!editingStaffId) {
                 form.reset({ name: "", role: "" });
            }
        }
    }, [staffToEdit, isStaffFormDialogOpen, editingStaffId, form.reset]);

    const handleOpenStaffFormDialogInternal = (staffId?: string) => {
        if (staffId) {
            openEditStaffDialog(staffId);
        } else {
            openStaffFormDialog();
        }
    };

    const handleCloseStaffFormDialogInternal = () => {
        closeStaffFormDialog();
    }

    const handleStaffDialogSubmit = (values: StaffFormValues) => {
        const trimmedName = values.name.trim();
        const trimmedRole = values.role.trim();
        if (editingStaffId && staffToEdit) {
            const oldValues = { ...staffToEdit };
            const result = updateStaffMemberInStore(editingStaffId, { name: trimmedName, role: trimmedRole });
            if(result.success){
                logAuditEvent('UPDATE_STAFF', `Updated staff member "${trimmedName}" (ID: ${editingStaffId})`, 'success', undefined, editingStaffId, oldValues, values);
                toast({ title: "Staff Updated", description: `"${trimmedName}" updated.` });
                handleCloseStaffFormDialogInternal();
            } else {
                form.setError("name", {type: "manual", message: result.message || "Failed to update staff member."});
                toast({ title: "Error", description: result.message, variant: "destructive"});
            }
        } else {
            const result = addStaffMemberToStore({ name: trimmedName, role: trimmedRole });
            if(result.success && result.data){
                logAuditEvent('ADD_STAFF', `Added staff member "${trimmedName}"`, 'success', undefined, result.data.id, undefined, values);
                toast({ title: "Staff Added", description: `"${trimmedName}" added.` });
                handleCloseStaffFormDialogInternal();
            } else {
                form.setError("name", {type: "manual", message: result.message || "Failed to add staff member."});
                 toast({ title: "Error", description: result.message, variant: "destructive"});
            }
        }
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
    
    const validStaffMembers = staffMembers.filter(s => s && typeof s.id === 'string' && s.id.trim() !== "" && typeof s.name === 'string' && s.name.trim() !== "");


    return (
        <div className="p-4">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium">Staff List</h3>
                <Button onClick={() => handleOpenStaffFormDialogInternal()} size="sm"><PlusCircle className="mr-2 h-4 w-4"/>Add Staff</Button>
            </div>
            <div className="max-h-[300px] overflow-y-auto pr-1">
                 <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Role</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {!isClient && validStaffMembers.length === 0 ? (
                            Array(2).fill(null).map((_, index) => (
                                <TableRow key={`skel-staff-pop-${index}`}>
                                    <TableCell><Skeleton className="h-5 w-24 rounded-md" /></TableCell>
                                    <TableCell><Skeleton className="h-5 w-20 rounded-md" /></TableCell>
                                    <TableCell className="text-right space-x-1"><Skeleton className="h-8 w-8 rounded-md inline-block" /><Skeleton className="h-8 w-8 rounded-md inline-block" /></TableCell>
                                </TableRow>
                            ))
                        ) : validStaffMembers.length > 0 ? (
                            validStaffMembers.map((s) => (
                                <TableRow key={s.id}>
                                    <TableCell className="font-medium truncate max-w-[120px] sm:max-w-xs">{s.name}</TableCell>
                                    <TableCell className="truncate max-w-[100px] sm:max-w-xs">{s.role}</TableCell>
                                    <TableCell className="text-right space-x-1">
                                         <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleOpenStaffFormDialogInternal(s.id)} aria-label={`Edit ${s.name}`}><Edit className="h-4 w-4" /></Button>
                                         <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-8 w-8" onClick={() => handleDeleteStaffConfirmation(s.id)} aria-label={`Delete ${s.name}`}><Trash2 className="h-4 w-4" /></Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                             <TableRow><TableCell colSpan={3} className="text-center h-24">No staff members defined.</TableCell></TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
             <Dialog open={isStaffFormDialogOpen && (editingStaffId !== null || staffToEdit === null)} onOpenChange={(isOpen) => {if (!isOpen) handleCloseStaffFormDialogInternal();}}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{editingStaffId ? 'Edit Staff Member' : 'Add New Staff Member'}</DialogTitle>
                        <DialogDescription>
                            {editingStaffId && staffToEdit ? `Update details for ${staffToEdit.name}.` : 'Enter the details for the new staff member.'}
                        </DialogDescription>
                    </DialogHeader>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(handleStaffDialogSubmit)} className="grid gap-4 py-4">
                            <FormField control={form.control} name="name" render={({ field }) => (<FormItem className="grid grid-cols-4 items-center gap-4"><FormLabel className="text-right">Name *</FormLabel><FormControl className="col-span-3"><Input placeholder="e.g., John Doe" {...field} /></FormControl><FormMessage className="col-span-4 text-right"/></FormItem>)} />
                            <FormField control={form.control} name="role" render={({ field }) => (<FormItem className="grid grid-cols-4 items-center gap-4"><FormLabel className="text-right">Role *</FormLabel><FormControl className="col-span-3"><Input placeholder="e.g., Teacher, Administrator" {...field} /></FormControl><FormMessage className="col-span-4 text-right"/></FormItem>)} />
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
                    <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Are you sure?</AlertDialogTitle><AlertDialogDescription>Deleting staff member "{staffAboutToBeDeleted.name}" cannot be undone.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel onClick={() => {setIsDeleteStaffAlertDialogOpen(false); setStaffToDeleteId(null);}}>Cancel</AlertDialogCancel><AlertDialogAction onClick={executeDeleteStaff} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
                </AlertDialog>
            )}
        </div>
    );
};

const GradesManagementPopoverContent: React.FC = () => {
    const { toast } = useToast();
    const { grades, addGrade: addGradeToStore, updateGrade: updateGradeInStore, deleteGrade: deleteGradeFromStore, getGradeById } = useSettingsStore();
    const {
        isAddLocationDialogOpen: isGradeFormDialogOpen, // Re-using location dialog state slices for grades for simplicity here
        openAddLocationDialog: openGradeFormDialog,
        closeAddLocationDialog: closeGradeFormDialog,
        editingLocationId: editingGradeId, // Re-using
        openEditLocationDialog: openEditGradeDialog, // Re-using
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

    React.useEffect(() => setIsClient(true), []);

    React.useEffect(() => {
        if (isGradeFormDialogOpen) { 
            if (gradeToEdit && editingGradeId === gradeToEdit.id) {
                form.reset({ name: gradeToEdit.name });
            } else if (!editingGradeId) {
                 form.reset({ name: "" });
            }
        }
    }, [gradeToEdit, isGradeFormDialogOpen, editingGradeId, form.reset]);

    const handleOpenGradeFormDialogInternal = (gradeId?: string) => {
        if (gradeId) {
            openEditGradeDialog(gradeId);
        } else {
            openGradeFormDialog();
        }
    };

    const handleCloseGradeFormDialogInternal = () => {
        closeGradeFormDialog();
    }

    const handleGradeDialogSubmit = (values: GradeFormValues) => {
        const trimmedName = values.name.trim();
        if (editingGradeId && gradeToEdit) {
            const oldValues = { ...gradeToEdit };
            const result = updateGradeInStore(editingGradeId, { name: trimmedName });
             if(result.success){
                logAuditEvent('UPDATE_GRADE', `Updated grade/class from "${oldValues.name}" to "${trimmedName}" (ID: ${editingGradeId})`, 'success', undefined, editingGradeId, oldValues, values);
                toast({ title: "Grade Updated", description: `"${trimmedName}" updated.` });
                handleCloseGradeFormDialogInternal();
            } else {
                form.setError("name", {type: "manual", message: result.message || "Failed to update grade/class."});
                toast({ title: "Error", description: result.message, variant: "destructive"});
            }

        } else {
            const result = addGradeToStore({ name: trimmedName });
            if(result.success && result.data){
                logAuditEvent('ADD_GRADE', `Added grade/class "${trimmedName}"`, 'success', undefined, result.data.id, undefined, values);
                toast({ title: "Grade Added", description: `"${trimmedName}" added.` });
                handleCloseGradeFormDialogInternal();
            } else {
                 form.setError("name", {type: "manual", message: result.message || "Failed to add grade/class."});
                 toast({ title: "Error", description: result.message, variant: "destructive"});
            }
        }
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
    
    const validGrades = grades.filter(g => g && typeof g.id === 'string' && g.id.trim() !== "" && typeof g.name === 'string' && g.name.trim() !== "");

    return (
        <div className="p-4">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium">Grade/Class List</h3>
                <Button onClick={() => handleOpenGradeFormDialogInternal()} size="sm"><PlusCircle className="mr-2 h-4 w-4"/>Add Grade/Class</Button>
            </div>
             <div className="max-h-[300px] overflow-y-auto pr-1">
                 <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {!isClient && validGrades.length === 0 ? (
                            Array(2).fill(null).map((_, index) => (
                                <TableRow key={`skel-grade-pop-${index}`}>
                                    <TableCell><Skeleton className="h-5 w-24 rounded-md" /></TableCell>
                                    <TableCell className="text-right space-x-1"><Skeleton className="h-8 w-8 rounded-md inline-block" /><Skeleton className="h-8 w-8 rounded-md inline-block" /></TableCell>
                                </TableRow>
                            ))
                        ) : validGrades.length > 0 ? (
                            validGrades.map((g) => (
                                <TableRow key={g.id}>
                                    <TableCell className="font-medium truncate max-w-[150px] sm:max-w-xs">{g.name}</TableCell>
                                    <TableCell className="text-right space-x-1">
                                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleOpenGradeFormDialogInternal(g.id)} aria-label={`Edit ${g.name}`}><Edit className="h-4 w-4" /></Button>
                                        <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-8 w-8" onClick={() => handleDeleteGradeConfirmation(g.id)} aria-label={`Delete ${g.name}`}><Trash2 className="h-4 w-4" /></Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow><TableCell colSpan={2} className="text-center h-24">No grades or classes defined.</TableCell></TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
            <Dialog open={isGradeFormDialogOpen && (editingGradeId !== null || gradeToEdit === null)} onOpenChange={(isOpen) => {if (!isOpen) handleCloseGradeFormDialogInternal(); }}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader><DialogTitle>{editingGradeId ? 'Edit Grade/Class' : 'Add New Grade/Class'}</DialogTitle><DialogDescription>{editingGradeId && gradeToEdit ? `Update details for ${gradeToEdit.name}.` : 'Enter the name for the new grade or class.'}</DialogDescription></DialogHeader>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(handleGradeDialogSubmit)} className="grid gap-4 py-4">
                             <FormField control={form.control} name="name" render={({ field }) => (<FormItem className="grid grid-cols-4 items-center gap-4"><FormLabel className="text-right">Name *</FormLabel><FormControl className="col-span-3"><Input placeholder="e.g., Grade 6B, Art Class" {...field} /></FormControl><FormMessage className="col-span-4 text-right" /></FormItem>)} />
                            <DialogFooter>
                                <DialogClose asChild><Button type="button" variant="outline" onClick={handleCloseGradeFormDialogInternal}>Cancel</Button></DialogClose>
                                <Button type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? (editingGradeId ? 'Saving...' : 'Adding...') : (editingGradeId ? 'Save Changes' : 'Add Grade')}</Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>
            {gradeAboutToBeDeleted && (
                <AlertDialog open={isDeleteGradeAlertDialogOpen} onOpenChange={(isOpen) => {setIsDeleteGradeAlertDialogOpen(isOpen); if(!isOpen) setGradeToDeleteId(null);}}>
                    <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Are you sure?</AlertDialogTitle><AlertDialogDescription>Deleting grade/class "{gradeAboutToBeDeleted.name}" cannot be undone.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel onClick={() => {setIsDeleteGradeAlertDialogOpen(false); setGradeToDeleteId(null);}}>Cancel</AlertDialogCancel><AlertDialogAction onClick={executeDeleteGrade} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
                </AlertDialog>
            )}
        </div>
    );
};


export default function SettingsPage() {
  const {
    categories, addCategory, updateCategory, deleteCategory,
    units, addUnit, updateUnit, deleteUnit,
    suppliers, addSupplier, updateSupplier, deleteSupplier,
  } = useSettingsStore();

  const [isClient, setIsClient] = React.useState(false);

  React.useEffect(() => {
    setIsClient(true);
    logAuditEvent('VIEW_SETTINGS_PAGE', 'User viewed general settings page.');
  }, []);

  const commonActions = {
    category: { add: addCategory, update: updateCategory, delete: deleteCategory },
    unit: { add: addUnit, update: updateUnit, delete: deleteUnit },
    supplier: { add: addSupplier, update: updateSupplier, delete: deleteSupplier },
  };

  return (
    <div className="flex flex-col gap-6 md:gap-8 w-full">
      <h1 className="text-3xl font-bold">Settings</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
              <CardHeader><CardTitle>Manage Staff Members</CardTitle><CardDescription>Add, edit, or remove staff members.</CardDescription></CardHeader>
              <CardContent className="flex justify-center items-center py-6"><Users className="h-16 w-16 text-muted-foreground" /></CardContent>
              <CardFooter>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button className="w-full">Manage Staff <Cog className="ml-2 h-4 w-4" /></Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[400px] sm:w-[500px] md:w-[600px] p-0" align="start">
                    <StaffManagementPopoverContent />
                  </PopoverContent>
                </Popover>
              </CardFooter>
          </Card>

          <Card>
              <CardHeader><CardTitle>Manage Grades/Classes</CardTitle><CardDescription>Add, edit, or remove grades or classes.</CardDescription></CardHeader>
              <CardContent className="flex justify-center items-center py-6"><BookOpen className="h-16 w-16 text-muted-foreground" /></CardContent>
              <CardFooter>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button className="w-full">Manage Grades <Cog className="ml-2 h-4 w-4" /></Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[400px] sm:w-[500px] md:w-[600px] p-0" align="start">
                     <GradesManagementPopoverContent />
                  </PopoverContent>
                </Popover>
              </CardFooter>
          </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <EditableNameList
          title="Item Categories"
          description="Manage categories for inventory items."
          itemType="category"
          items={categories}
          onAdd={(name, type) => commonActions[type].add(name)}
          onUpdate={(oldName, newName, type) => commonActions[type].update(oldName, newName)}
          onDelete={(name, type) => commonActions[type].delete(name)}
          isLoading={!isClient}
        />

        <EditableNameList
          title="Item Units"
          description="Manage units of measurement for items."
          itemType="unit"
          items={units}
          onAdd={(name, type) => commonActions[type].add(name)}
          onUpdate={(oldName, newName, type) => commonActions[type].update(oldName, newName)}
          onDelete={(name, type) => commonActions[type].delete(name)}
          isLoading={!isClient}
        />

        <EditableNameList
          title="Suppliers"
          description="Manage list of suppliers."
          itemType="supplier"
          items={suppliers}
          onAdd={(name, type) => commonActions[type].add(name)}
          onUpdate={(oldName, newName, type) => commonActions[type].update(oldName, newName)}
          onDelete={(name, type) => commonActions[type].delete(name)}
          isLoading={!isClient}
        />
      </div>
    </div>
  );
}

