

'use client';

import * as React from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PlusCircle, Trash2, Edit, ArrowRight, Users, BookOpen, Cog } from "lucide-react";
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
import { simpleNameSchema } from '@/lib/schemas';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Skeleton } from '@/components/ui/skeleton';
import { logAuditEvent } from '@/lib/audit-logger';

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
    if (activeDialogType === itemType && currentEditingName && dialogMode === 'edit') {
      form.reset({ name: currentEditingName });
    } else if (dialogMode === 'add') {
      form.reset({ name: "" });
    }
     // @ts-ignore - Zod schema is dynamically created
    form.resolver = zodResolver(simpleNameSchema(itemType || 'value'));
    form.trigger().then(() => form.clearErrors());
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dialogMode, currentEditingName, activeDialogType, itemType, form.reset, form.setValue, form.trigger, form.clearErrors]);


  const handleOpenDialog = (name?: string) => {
    setActiveDialogType(itemType);
    if (name) {
      setDialogMode('edit');
      openEditDialog(name); // This sets currentEditingName in the store
    } else {
      setDialogMode('add');
      openFormDialog();
    }
  };

  const handleCloseDialog = () => {
    setDialogMode(null);
    setActiveDialogType(null);
    closeFormDialog(); // This also resets currentEditingName in the store
  };

  const handleSubmit = (values: SimpleNameFormValues) => {
    let result: { success: boolean, message?: string } | undefined;
    if (dialogMode === 'edit' && currentEditingName) {
      result = onUpdate(currentEditingName, values.name, itemType);
      logAuditEvent(`UPDATE_${itemType.toUpperCase()}` as any, `Updated ${itemType} from "${currentEditingName}" to "${values.name}"`, result?.success ? 'success' : 'failure', undefined, undefined, {oldName: currentEditingName}, {newName: values.name});
    } else if (dialogMode === 'add') {
      result = onAdd(values.name, itemType);
      logAuditEvent(`ADD_${itemType.toUpperCase()}` as any, `Added ${itemType} "${values.name}"`, result?.success ? 'success' : 'failure', undefined, undefined, undefined, {name: values.name});
    }

    if (result?.success) {
      toast({ title: `${itemType.charAt(0).toUpperCase() + itemType.slice(1)} ${dialogMode === 'edit' ? 'Updated' : 'Added'}`, description: result.message || `"${values.name.trim()}" processed.` });
      handleCloseDialog();
    } else {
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
    <Card className="h-full flex flex-col"> {/* Ensure card takes full height of grid cell and content grows */}
      <CardHeader className="flex flex-row items-center justify-between pb-4">
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <Button onClick={() => handleOpenDialog()} size="sm">
          <PlusCircle className="mr-2 h-4 w-4" />Add
        </Button>
      </CardHeader>
      <CardContent className="space-y-2 flex-grow overflow-y-auto pr-1 max-h-[200px] sm:max-h-[250px] md:max-h-[300px]"> {/* Content area grows and scrolls, adjusted max-height */}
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
        ) : items.length > 0 ? items.map((item) => (
          <div key={item} className="flex items-center justify-between p-2 border rounded-md bg-muted/50">
            <span className="truncate pr-2 max-w-[calc(100%-6rem)] sm:max-w-[calc(100%-7rem)]">{item}</span> {/* Ensure text truncates */}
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
    <div className="flex flex-col gap-6 md:gap-8">
      <h1 className="text-3xl font-bold">Settings</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
              <CardHeader><CardTitle>Manage Staff Members</CardTitle><CardDescription>Add, edit, or remove staff members.</CardDescription></CardHeader>
              <CardContent className="flex justify-center items-center py-6"><Users className="h-16 w-16 text-muted-foreground" /></CardContent>
              <CardFooter><Button asChild className="w-full"><Link href="/settings/staff">Go to Staff Management <ArrowRight className="ml-2 h-4 w-4" /></Link></Button></CardFooter>
          </Card>

          <Card>
              <CardHeader><CardTitle>Manage Grades/Classes</CardTitle><CardDescription>Add, edit, or remove grades or classes.</CardDescription></CardHeader>
              <CardContent className="flex justify-center items-center py-6"><BookOpen className="h-16 w-16 text-muted-foreground" /></CardContent>
              <CardFooter><Button asChild className="w-full"><Link href="/settings/grades">Go to Grade Management <ArrowRight className="ml-2 h-4 w-4" /></Link></Button></CardFooter>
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

