
'use client';

import * as React from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PlusCircle, Trash2, Edit, ArrowRight, Users, BookOpen } from "lucide-react"; 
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
import { useSettingsStore, useUIDialogStore } from '@/lib/store'; // Updated store import
import { simpleNameSchema } from '@/lib/schemas';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Skeleton } from '@/components/ui/skeleton';

type SettingType = 'category' | 'unit' | 'supplier';
type SimpleNameFormValues = z.infer<ReturnType<typeof simpleNameSchema>>;


export default function SettingsPage() {
    const { toast } = useToast();
    const {
        categories, addCategory, updateCategory, deleteCategory,
        units, addUnit, updateUnit, deleteUnit,
        suppliers, addSupplier, updateSupplier, deleteSupplier,
    } = useSettingsStore();
    const { 
        isAddItemDialogOpen: isGenericFormDialogOpen, // Using AddItemDialog for generic add/edit
        openAddItemDialog: openGenericFormDialog,
        closeAddItemDialog: closeGenericFormDialog,
        editingItemId: editingName, // Use editingItemId for the name being edited
        openEditItemDialog: openEditGenericDialog, // Use openEditItemDialog
    } = useUIDialogStore();

    const [isClient, setIsClient] = React.useState(false);
    const [dialogType, setDialogType] = React.useState<SettingType | null>(null); // To know which setting we are editing
    
    const [alertOpen, setAlertOpen] = React.useState(false);
    const [nameToDelete, setNameToDelete] = React.useState<string | null>(null);
    const [typeToDelete, setTypeToDelete] = React.useState<SettingType | null>(null);

    const form = useForm<SimpleNameFormValues>({
      resolver: zodResolver(simpleNameSchema(dialogType || 'value')), 
      defaultValues: { name: "" },
    });

    React.useEffect(() => {
        setIsClient(true);
    }, []);
    
    React.useEffect(() => {
        if (dialogType) {
            form.reset(undefined, { keepValues: false }); 
            // @ts-ignore - Zod schema is dynamically created
            form.resolver = zodResolver(simpleNameSchema(dialogType || 'value'));
            if (editingName && isGenericFormDialogOpen) { // Check if dialog is for editing
              form.setValue('name', editingName);
            } else {
              form.setValue('name', '');
            }
            form.trigger().then(() => form.clearErrors()); // Clear previous errors
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dialogType, editingName, isGenericFormDialogOpen]); 

    const handleOpenDialogInternal = (type: SettingType, currentName?: string) => {
        setDialogType(type);
        if (currentName) {
            openEditGenericDialog(currentName); // Pass currentName as editingItemId
        } else {
            form.reset({ name: "" }); // Clear form for add
            openGenericFormDialog();
        }
    };

    const handleCloseDialogInternal = () => {
        closeGenericFormDialog(); // This also resets editingItemId in the store
        setDialogType(null); // Reset dialogType as well
    };

    const handleSubmit = (values: SimpleNameFormValues) => {
        if (!dialogType) return;
        
        let result: { success: boolean, message?: string } | undefined;
        const actionMap = {
            category: { add: addCategory, update: updateCategory },
            unit: { add: addUnit, update: updateUnit },
            supplier: { add: addSupplier, update: updateSupplier },
        };

        if (editingName) { // If editingName is set, it's an update
            result = actionMap[dialogType].update(editingName, values.name);
        } else { // Otherwise, it's an add
            result = actionMap[dialogType].add(values.name);
        }

        if (result?.success) {
            toast({ title: `${dialogType.charAt(0).toUpperCase() + dialogType.slice(1)} ${editingName ? 'Updated' : 'Added'}`, description: result.message || `"${values.name.trim()}" processed.` });
            handleCloseDialogInternal();
        } else {
            toast({ title: "Error", description: result?.message || "An unknown error occurred.", variant: "destructive" });
        }
    };

    const openDeleteAlert = (name: string, type: SettingType) => {
        setNameToDelete(name);
        setTypeToDelete(type);
        setAlertOpen(true);
    };
    
    const closeDeleteAlert = () => {
        setAlertOpen(false);
        setNameToDelete(null);
        setTypeToDelete(null);
    };

    const executeDelete = () => {
        if (nameToDelete && typeToDelete) {
            const deleteActionMap = {
                category: deleteCategory,
                unit: deleteUnit,
                supplier: deleteSupplier,
            };
            deleteActionMap[typeToDelete](nameToDelete);
            toast({ title: `${typeToDelete.charAt(0).toUpperCase() + typeToDelete.slice(1)} Deleted`, description: `"${nameToDelete}" removed.`, variant: "destructive" });
        }
        closeDeleteAlert();
    };

    const renderListItems = (items: string[], type: SettingType) => (
        items.length > 0 ? items.map((item) => (
            <div key={item} className="flex items-center justify-between p-2 border rounded-md bg-muted/50">
                <span>{item}</span>
                <div className="space-x-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleOpenDialogInternal(type, item)} aria-label={`Edit ${item}`}>
                        <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-8 w-8" onClick={() => openDeleteAlert(item, type)} aria-label={`Delete ${item}`}>
                        <Trash2 className="h-4 w-4" />
                    </Button>
                </div>
            </div>
        )) : <p className="text-sm text-muted-foreground text-center py-4">No {type}s defined. Add one to get started.</p>
    );

    const renderListSkeletons = (type: SettingType) => (
        Array(3).fill(null).map((_, index) => (
            <div key={`skel-${type}-${index}`} className="flex items-center justify-between p-2 border rounded-md bg-muted/50">
                <Skeleton className="h-5 w-2/3 rounded-md" />
                <div className="space-x-1">
                    <Skeleton className="h-8 w-8 rounded-md" />
                    <Skeleton className="h-8 w-8 rounded-md" />
                </div>
            </div>
        ))
    );


    return (
        <>
            <h1 className="text-3xl font-bold mb-6">Settings</h1>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                    <CardHeader><CardTitle>Manage Staff Members</CardTitle><CardDescription>Add, edit, or remove staff members.</CardDescription></CardHeader>
                    <CardContent><Users className="h-16 w-16 text-muted-foreground mx-auto mb-4" /></CardContent>
                    <CardFooter><Button asChild className="w-full"><Link href="/settings/staff">Go to Staff Management <ArrowRight className="ml-2 h-4 w-4" /></Link></Button></CardFooter>
                </Card>

                <Card>
                    <CardHeader><CardTitle>Manage Grades/Classes</CardTitle><CardDescription>Add, edit, or remove grades or classes.</CardDescription></CardHeader>
                     <CardContent><BookOpen className="h-16 w-16 text-muted-foreground mx-auto mb-4" /></CardContent>
                    <CardFooter><Button asChild className="w-full"><Link href="/settings/grades">Go to Grade Management <ArrowRight className="ml-2 h-4 w-4" /></Link></Button></CardFooter>
                </Card>
                
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-4"><div><CardTitle>Item Categories</CardTitle><CardDescription>Manage categories for inventory items.</CardDescription></div><Button onClick={() => handleOpenDialogInternal('category')} size="sm"><PlusCircle className="mr-2 h-4 w-4" />Add</Button></CardHeader>
                    <CardContent className="space-y-2 max-h-60 overflow-y-auto pr-2">
                        {isClient ? renderListItems(categories, 'category') : renderListSkeletons('category')}
                    </CardContent>
                </Card>

                <Card>
                     <CardHeader className="flex flex-row items-center justify-between pb-4"><div><CardTitle>Item Units</CardTitle><CardDescription>Manage units of measurement for items.</CardDescription></div><Button onClick={() => handleOpenDialogInternal('unit')} size="sm"><PlusCircle className="mr-2 h-4 w-4" />Add</Button></CardHeader>
                    <CardContent className="space-y-2 max-h-60 overflow-y-auto pr-2">
                        {isClient ? renderListItems(units, 'unit') : renderListSkeletons('unit')}
                    </CardContent>
                </Card>
                
                <Card className="mb-6 md:mb-8 lg:col-span-2">
                     <CardHeader className="flex flex-row items-center justify-between pb-4"><div><CardTitle>Suppliers</CardTitle><CardDescription>Manage list of suppliers.</CardDescription></div><Button onClick={() => handleOpenDialogInternal('supplier')} size="sm"><PlusCircle className="mr-2 h-4 w-4" />Add</Button></CardHeader>
                    <CardContent className="space-y-2 max-h-60 overflow-y-auto pr-2">
                        {isClient ? renderListItems(suppliers, 'supplier') : renderListSkeletons('supplier')}
                    </CardContent>
                </Card>
            </div>

            <Dialog open={isGenericFormDialogOpen} onOpenChange={(isOpen) => {if (!isOpen) handleCloseDialogInternal(); }}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{editingName ? 'Edit' : 'Add New'} {dialogType?.charAt(0).toUpperCase() + (dialogType?.slice(1) ?? '')}</DialogTitle>
                        <DialogDescription>
                            {editingName ? `Update the name for "${editingName}".` : `Enter the name for the new ${dialogType}.`}
                        </DialogDescription>
                    </DialogHeader>
                     <Form {...form}>
                        <form onSubmit={form.handleSubmit(handleSubmit)} className="grid gap-4 py-4">
                             <FormField
                                control={form.control}
                                name="name"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel htmlFor={`${dialogType}-name`} className="sr-only">{dialogType} Name</FormLabel>
                                        <FormControl>
                                            <Input id={`${dialogType}-name`} placeholder={`e.g., ${dialogType === 'category' ? 'Stationery' : dialogType === 'unit' ? 'Packets' : 'School Supplies Co.'}`} {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <DialogFooter>
                                <DialogClose asChild><Button type="button" variant="outline" onClick={handleCloseDialogInternal}>Cancel</Button></DialogClose>
                                <Button type="submit" disabled={form.formState.isSubmitting}>
                                  {form.formState.isSubmitting ? (editingName ? 'Saving...' : `Adding ${dialogType}...`) : (editingName ? 'Save Changes' : `Add ${dialogType}`)}
                                </Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>

            {nameToDelete && typeToDelete && (
                <AlertDialog open={alertOpen} onOpenChange={(isOpen) => {if(!isOpen) closeDeleteAlert(); else setAlertOpen(true)}}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Deleting {typeToDelete} "{nameToDelete}" might affect existing records. This action cannot be undone.
                        </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                        <AlertDialogCancel onClick={closeDeleteAlert}>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={executeDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                            Delete
                        </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
        </>
    );
}

