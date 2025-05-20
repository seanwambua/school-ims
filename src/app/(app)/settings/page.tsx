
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
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage, RHFFormProvider } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useSettingsStore, useUIDialogStore } from '@/lib/store';
import { simpleNameSchema, supplierFormSchema } from '@/lib/schemas'; // Updated import
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { motion as fm } from "framer-motion";
import { StaffManagementSection } from '@/components/management/StaffManagementSection';
import { GradesManagementSection } from '@/components/management/GradesManagementSection';
import { getDisplayValue } from '@/lib/utils';
import type { Category, Unit, Supplier } from '@/lib/types'; // Import types


type SettingType = 'category' | 'unit' | 'supplier';
type SimpleNameFormValues = z.infer<ReturnType<typeof simpleNameSchema>>;
type SupplierFormValuesLocal = z.infer<typeof supplierFormSchema>;


interface EditableNameListProps {
  title: string;
  description: string;
  itemType: SettingType;
  items: Array<Category | Unit | Supplier>; 
  onAdd: (data: SimpleNameFormValues | SupplierFormValuesLocal, type: SettingType) => Promise<any | null >; 
  onUpdate: (id: string, data: SimpleNameFormValues | SupplierFormValuesLocal, type: SettingType) => Promise<boolean>; 
  onDelete: (id: string, type: SettingType) => Promise<boolean>; 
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
    editingItemId: currentEditingId, 
    openEditItemDialog: openEditDialog,
  } = useUIDialogStore();

  const [dialogMode, setDialogMode] = React.useState<'add' | 'edit' | null>(null);
  const [activeDialogType, setActiveDialogType] = React.useState<SettingType | null>(null);

  const [alertOpen, setAlertOpen] = React.useState(false);
  const [itemToDelete, setItemToDelete] = React.useState<{id: string, name: string} | null>(null);

  const formSchema = itemType === 'supplier' ? supplierFormSchema : simpleNameSchema(itemType);
  const form = useForm<SimpleNameFormValues | SupplierFormValuesLocal>({ // Union type for form values
    resolver: zodResolver(formSchema),
    defaultValues: itemType === 'supplier' 
        ? { name: "", contactName: "", contactEmail: "", contactPhone: "" } 
        : { name: "" },
  });

  React.useEffect(() => {
    if (activeDialogType === itemType) {
      if (dialogMode === 'edit' && currentEditingId) {
        const itemToEdit = items.find(item => item.id === currentEditingId);
        if (itemToEdit) {
            if (itemType === 'supplier') {
                const supplierItem = itemToEdit as Supplier;
                 form.reset({ 
                    name: getDisplayValue(supplierItem.name),
                    contactName: getDisplayValue(supplierItem.contactName) || "",
                    contactEmail: getDisplayValue(supplierItem.contactEmail) || "",
                    contactPhone: getDisplayValue(supplierItem.contactPhone) || "",
                });
            } else {
                form.reset({ name: getDisplayValue(itemToEdit.name) });
            }
        } else {
             form.reset(itemType === 'supplier' ? { name: "", contactName: "", contactEmail: "", contactPhone: "" } : { name: "" });
        }
      } else if (dialogMode === 'add') {
         form.reset(itemType === 'supplier' ? { name: "", contactName: "", contactEmail: "", contactPhone: "" } : { name: "" });
      }
    }
  }, [dialogMode, currentEditingId, activeDialogType, itemType, form, items]);

  const handleOpenDialog = (itemId?: string) => { 
    setActiveDialogType(itemType);
    if (itemId) {
      setDialogMode('edit');
      openEditDialog(itemId);
    } else {
      setDialogMode('add');
      form.reset(itemType === 'supplier' ? { name: "", contactName: "", contactEmail: "", contactPhone: "" } : { name: "" });
      openFormDialog();
    }
  };

  const handleCloseDialog = () => {
    setDialogMode(null);
    setActiveDialogType(null);
    closeFormDialog();
    form.reset(itemType === 'supplier' ? { name: "", contactName: "", contactEmail: "", contactPhone: "" } : { name: "" });
  };

  const handleSubmit = async (values: SimpleNameFormValues | SupplierFormValuesLocal) => {
    const trimmedName = 'name' in values ? values.name.trim() : ''; // Ensure name exists
    let success = false;
    let message: string | undefined;

    if (dialogMode === 'edit' && currentEditingId) {
      success = await onUpdate(currentEditingId, values, itemType);
      message = success ? `"${trimmedName}" updated.` : useSettingsStore.getState().error || "Failed to update.";
    } else if (dialogMode === 'add') {
      const result = await onAdd(values, itemType);
      success = !!result;
      message = success ? `"${trimmedName}" added.` : useSettingsStore.getState().error || "Failed to add.";
    }

    if (success) {
      toast({ title: `${itemType.charAt(0).toUpperCase() + itemType.slice(1)} ${dialogMode === 'edit' ? 'Updated' : 'Added'}`, description: message });
      handleCloseDialog();
    } else {
      form.setError("name", {type: "manual", message: message || "An unknown error occurred."})
      toast({ title: "Error", description: message || "An unknown error occurred.", variant: "destructive" });
    }
  };

  const openDeleteConfirmation = (item: {id: string, name: string}) => { 
    setItemToDelete(item);
    setAlertOpen(true);
  };

  const closeDeleteConfirmation = () => {
    setAlertOpen(false);
    setItemToDelete(null);
  };

  const executeDelete = async () => {
    if (itemToDelete) {
      const success = await onDelete(itemToDelete.id, itemType);
      if (success) {
        toast({ title: `${itemType.charAt(0).toUpperCase() + itemType.slice(1)} Deleted`, description: `"${getDisplayValue(itemToDelete.name)}" removed.`, variant: "default" });
      } else {
         toast({ title: "Error Deleting", description: useSettingsStore.getState().error || `Failed to delete ${itemType}.`, variant: "destructive" });
      }
    }
    closeDeleteConfirmation();
  };

  const isThisListDialogActive = isFormDialogOpen && activeDialogType === itemType;
  const displayItems = items.filter(item => item && typeof item.id === 'string' && item.id.trim() !== "" && typeof item.name === 'string' && item.name.trim() !== "");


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
      <CardContent className="flex-grow overflow-hidden">
        <ScrollArea className="h-full max-h-[200px] sm:max-h-[250px] md:max-h-[300px] pr-3">
          <div className="space-y-2">
            {isLoading ? (
              Array(3).fill(null).map((_, index) => (
                <div key={`skel-${itemType}-${index}`} className="flex items-center justify-between p-2 border rounded-md bg-muted/50"><Skeleton className="h-5 w-2/3 rounded-md" /><div className="space-x-1"><Skeleton className="h-8 w-8 rounded-md" /><Skeleton className="h-8 w-8 rounded-md" /></div></div>
              ))
            ) : displayItems.length > 0 ? displayItems.map((item) => (
              <div key={item.id} className="flex items-center justify-between p-2 border rounded-md bg-muted/50"><span className="truncate pr-2 max-w-[calc(100%-6rem)] sm:max-w-[calc(100%-7rem)]">{getDisplayValue(item.name)}</span><div className="space-x-1 shrink-0"><Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleOpenDialog(item.id)} aria-label={`Edit ${getDisplayValue(item.name)}`}><Edit className="h-4 w-4" /></Button><Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-8 w-8" onClick={() => openDeleteConfirmation(item)} aria-label={`Delete ${getDisplayValue(item.name)}`}><Trash2 className="h-4 w-4" /></Button></div></div>
            )) : <p className="text-sm text-muted-foreground text-center py-4">No {itemType}s defined. Add one to get started.</p>}
          </div>
        </ScrollArea>
      </CardContent>

      <Dialog open={isThisListDialogActive && dialogMode !== null} onOpenChange={(isOpen) => { if (!isOpen) handleCloseDialog(); }}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>{dialogMode === 'edit' ? 'Edit' : 'Add New'} {itemType.charAt(0).toUpperCase() + itemType.slice(1)}</DialogTitle>
              <DialogDescription>
                {dialogMode === 'edit' && currentEditingId ? `Update the details for "${getDisplayValue(items.find(i=>i.id === currentEditingId)?.name || "")}".` : `Enter the details for the new ${itemType}.`}
              </DialogDescription>
            </DialogHeader>
            <RHFFormProvider {...form}>
              <form onSubmit={form.handleSubmit(handleSubmit)} className="grid gap-4 py-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel htmlFor={`${itemType}-name`}>{itemType === 'supplier' ? 'Supplier Name *' : 'Name *'}</FormLabel>
                      <FormControl>
                        <Input id={`${itemType}-name`} placeholder={`e.g., ${itemType === 'category' ? 'Stationery' : itemType === 'unit' ? 'Packets' : 'School Supplies Co.'}`} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {itemType === 'supplier' && (
                    <>
                        <FormField control={form.control} name="contactName" render={({ field }) => (<FormItem><FormLabel>Contact Name</FormLabel><FormControl><Input placeholder="e.g., Jane Doe" {...field} value={field.value ?? ''}/></FormControl><FormMessage /></FormItem>)} />
                        <FormField control={form.control} name="contactEmail" render={({ field }) => (<FormItem><FormLabel>Contact Email</FormLabel><FormControl><Input type="email" placeholder="e.g., jane@supplier.com" {...field} value={field.value ?? ''}/></FormControl><FormMessage /></FormItem>)} />
                        <FormField control={form.control} name="contactPhone" render={({ field }) => (<FormItem><FormLabel>Contact Phone</FormLabel><FormControl><Input placeholder="e.g., +1-555-0100" {...field} value={field.value ?? ''}/></FormControl><FormMessage /></FormItem>)} />
                    </>
                )}
                <DialogFooter>
                  <DialogClose asChild><Button type="button" variant="outline" onClick={handleCloseDialog}>Cancel</Button></DialogClose>
                  <Button type="submit" disabled={form.formState.isSubmitting}>
                    {form.formState.isSubmitting ? (dialogMode === 'edit' ? 'Saving...' : `Adding ${itemType}...`) : (dialogMode === 'edit' ? 'Save Changes' : `Add ${itemType}`)}
                  </Button>
                </DialogFooter>
              </form>
            </RHFFormProvider>
          </DialogContent>
        </Dialog>

      {itemToDelete && (
        <AlertDialog open={alertOpen} onOpenChange={(isOpen) => { if (!isOpen) closeDeleteConfirmation(); else setAlertOpen(true); }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                Deleting {itemType} "{getDisplayValue(itemToDelete.name)}" cannot be undone. This may affect existing records.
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
    return <StaffManagementSection />;
};

const GradesManagementPopoverContent: React.FC = () => {
    return <GradesManagementSection />;
};

const pageVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: "easeOut",
    },
  },
};

export default function SettingsPage() {
  const {
    categories: storeCategories, addCategory, updateCategory, deleteCategory,
    units: storeUnits, addUnit, updateUnit, deleteUnit,
    suppliers: storeSuppliers, addSupplier, updateSupplier, deleteSupplier,
    fetchCategories, fetchUnits, fetchSuppliers, 
    isLoading: isLoadingSettings,
  } = useSettingsStore();

  const [isClient, setIsClient] = React.useState(false);

  React.useEffect(() => {
    setIsClient(true);
    fetchCategories();
    fetchUnits();
    fetchSuppliers();
  }, [fetchCategories, fetchUnits, fetchSuppliers]);


  return (
    <fm.div
      className="flex flex-col gap-6 md:gap-8 w-full"
      variants={pageVariants}
      initial="hidden"
      animate="visible"
    >
      <h1 className="text-2xl sm:text-3xl font-bold">Settings</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
              <CardHeader><CardTitle>Manage Staff Members</CardTitle><CardDescription>Add, edit, or remove staff members.</CardDescription></CardHeader>
              <CardContent className="flex justify-center items-center py-6 relative aspect-video">
                <Users className="h-20 w-20 text-muted-foreground" data-ai-hint="team people"/>
              </CardContent>
              <CardFooter>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button className="w-full">Manage Staff <Cog className="ml-2 h-4 w-4" /></Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-full max-w-lg sm:max-w-xl md:max-w-2xl lg:max-w-3xl p-0" align="center">
                    <StaffManagementPopoverContent />
                  </PopoverContent>
                </Popover>
              </CardFooter>
          </Card>

          <Card>
              <CardHeader><CardTitle>Manage Grades/Classes</CardTitle><CardDescription>Add, edit, or remove grades or classes.</CardDescription></CardHeader>
              <CardContent className="flex justify-center items-center py-6 relative aspect-video">
                 <BookOpen className="h-20 w-20 text-muted-foreground" data-ai-hint="education classroom"/>
              </CardContent>
              <CardFooter>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button className="w-full">Manage Grades <Cog className="ml-2 h-4 w-4" /></Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-full max-w-md sm:max-w-lg md:max-w-xl lg:max-w-2xl p-0" align="center">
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
          items={storeCategories}
          onAdd={(data, type) => addCategory(data as SimpleNameFormValues)}
          onUpdate={(id, data, type) => updateCategory(id, data as SimpleNameFormValues)}
          onDelete={(id, type) => deleteCategory(id)}
          isLoading={!isClient || isLoadingSettings}
        />

        <EditableNameList
          title="Item Units"
          description="Manage units of measurement for items."
          itemType="unit"
          items={storeUnits}
          onAdd={(data, type) => addUnit(data as SimpleNameFormValues)}
          onUpdate={(id, data, type) => updateUnit(id, data as SimpleNameFormValues)}
          onDelete={(id, type) => deleteUnit(id)}
          isLoading={!isClient || isLoadingSettings}
        />

        <EditableNameList
          title="Suppliers"
          description="Manage list of suppliers."
          itemType="supplier"
          items={storeSuppliers}
          onAdd={(data, type) => addSupplier(data as SupplierFormValuesLocal)}
          onUpdate={(id, data, type) => updateSupplier(id, data as SupplierFormValuesLocal)}
          onDelete={(id, type) => deleteSupplier(id)}
          isLoading={!isClient || isLoadingSettings}
        />
      </div>
    </fm.div>
  );
}
