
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
import { simpleNameSchema } from '@/lib/schemas';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Skeleton } from '@/components/ui/skeleton';
// import { logAuditEvent, useCurrentUserIdentity } from '@/lib/audit-logger'; // Audit logging disabled
import { ScrollArea } from '@/components/ui/scroll-area';
import { motion as fm } from "framer-motion"; 
import { StaffManagementSection } from '@/components/management/StaffManagementSection';
import { GradesManagementSection } from '@/components/management/GradesManagementSection';
import { getDisplayValue } from '@/lib/utils';


type SettingType = 'category' | 'unit' | 'supplier';
type SimpleNameFormValues = z.infer<ReturnType<typeof simpleNameSchema>>;

interface EditableNameListProps {
  title: string;
  description: string;
  itemType: SettingType;
  items: string[]; // These should be pre-processed with getDisplayValue before passing
  onAdd: (name: string, type: SettingType) => { success: boolean, message?: string };
  onUpdate: (oldName: string, newName: string, type: SettingType) => { success: boolean, message?: string };
  onDelete: (name: string, type: SettingType) => void;
  isLoading: boolean;
  // currentUserContext: ReturnType<typeof useCurrentUserIdentity>; // Audit logging disabled
}

const EditableNameList: React.FC<EditableNameListProps> = ({
  title,
  description,
  itemType,
  items, // Expecting already display-ready items
  onAdd,
  onUpdate,
  onDelete,
  isLoading,
  // currentUserContext, // Audit logging disabled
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
        form.reset({ name: currentEditingName }); // currentEditingName is already display value
      } else if (dialogMode === 'add') {
        form.reset({ name: "" });
      }
    }
  }, [dialogMode, currentEditingName, activeDialogType, itemType, form]);

  const handleOpenDialog = (name?: string) => {
    setActiveDialogType(itemType); 
    if (name) {
      setDialogMode('edit');
      openEditDialog(name); // name is already display value
    } else {
      setDialogMode('add');
      form.reset({ name: "" }); 
      openFormDialog();
    }
  };

  const handleCloseDialog = () => {
    setDialogMode(null);
    setActiveDialogType(null); 
    closeFormDialog(); 
    form.reset({ name: "" });
  };

  const handleSubmit = (values: SimpleNameFormValues) => {
    let result: { success: boolean, message?: string } | undefined;
    const trimmedName = values.name.trim(); // This is plain text from form
    if (dialogMode === 'edit' && currentEditingName) {
      // currentEditingName is the old display value. onUpdate will handle preparing it for storage.
      result = onUpdate(currentEditingName, trimmedName, itemType);
      // logAuditEvent({action: `UPDATE_${itemType.toUpperCase()}` as any, details: `Updated ${itemType} from "${currentEditingName}" to "${trimmedName}"`, status: result?.success ? 'success' : 'failure', userContext: currentUserContext, previousState: {name: currentEditingName}, newState: {name: trimmedName}}); // Audit logging disabled
    } else if (dialogMode === 'add') {
      // trimmedName is plain text. onAdd will handle preparing for storage.
      result = onAdd(trimmedName, itemType);
      // logAuditEvent({action: `ADD_${itemType.toUpperCase()}` as any, details: `Added ${itemType} "${trimmedName}"`, status: result?.success ? 'success' : 'failure', userContext: currentUserContext, newState: {name: trimmedName}}); // Audit logging disabled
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
    setNameToDelete(name); // name is display value
    setAlertOpen(true);
  };

  const closeDeleteConfirmation = () => {
    setAlertOpen(false);
    setNameToDelete(null);
  };

  const executeDelete = () => {
    if (nameToDelete) {
      // nameToDelete is display value. onDelete will handle finding the raw value if needed.
      onDelete(nameToDelete, itemType);
      // logAuditEvent({action: `DELETE_${itemType.toUpperCase()}` as any, details: `Deleted ${itemType} "${nameToDelete}"`, status: 'success', userContext: currentUserContext, previousState: {name: nameToDelete}}); // Audit logging disabled
      toast({ title: `${itemType.charAt(0).toUpperCase() + itemType.slice(1)} Deleted`, description: `"${nameToDelete}" removed.`, variant: "destructive" });
    }
    closeDeleteConfirmation();
  };
  
  const isThisListDialogActive = isFormDialogOpen && activeDialogType === itemType;
  const displayItems = items.filter(item => typeof item === 'string' && item.trim() !== "");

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
            ) : displayItems.length > 0 ? displayItems.map((item) => ( // Use displayItems
              <div key={item} className="flex items-center justify-between p-2 border rounded-md bg-muted/50"><span className="truncate pr-2 max-w-[calc(100%-6rem)] sm:max-w-[calc(100%-7rem)]">{item}</span><div className="space-x-1 shrink-0"><Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleOpenDialog(item)} aria-label={`Edit ${item}`}><Edit className="h-4 w-4" /></Button><Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-8 w-8" onClick={() => openDeleteConfirmation(item)} aria-label={`Delete ${item}`}><Trash2 className="h-4 w-4" /></Button></div></div>
            )) : <p className="text-sm text-muted-foreground text-center py-4">No {itemType}s defined. Add one to get started.</p>}
          </div>
        </ScrollArea>
      </CardContent>

      <Dialog open={isThisListDialogActive && dialogMode !== null} onOpenChange={(isOpen) => { if (!isOpen) handleCloseDialog(); }}>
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
  } = useSettingsStore();
  // const currentUser = useCurrentUserIdentity(); // Audit logging disabled

  const [isClient, setIsClient] = React.useState(false);

  React.useEffect(() => {
    setIsClient(true);
    // logAuditEvent({action: 'VIEW_SETTINGS_PAGE', details: 'User viewed general settings page.', userContext: currentUser}); // Audit logging disabled
  }, []); // Audit logging disabled

  // Prepare display-ready arrays
  const displayCategories = React.useMemo(() => isClient ? storeCategories.map(cat => getDisplayValue(cat)) : [], [isClient, storeCategories]);
  const displayUnits = React.useMemo(() => isClient ? storeUnits.map(unit => getDisplayValue(unit)) : [], [isClient, storeUnits]);
  const displaySuppliers = React.useMemo(() => isClient ? storeSuppliers.map(sup => getDisplayValue(sup)) : [], [isClient, storeSuppliers]);


  const commonActions = {
    category: { add: addCategory, update: updateCategory, delete: deleteCategory },
    unit: { add: addUnit, update: updateUnit, delete: deleteUnit },
    supplier: { add: addSupplier, update: updateSupplier, delete: deleteSupplier },
  };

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
              <CardContent className="flex justify-center items-center py-6"><Users className="h-16 w-16 text-muted-foreground" /></CardContent>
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
              <CardContent className="flex justify-center items-center py-6"><BookOpen className="h-16 w-16 text-muted-foreground" /></CardContent>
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
          items={displayCategories}
          onAdd={(name, type) => commonActions[type].add(name)} // Name is plain text
          onUpdate={(oldName, newName, type) => commonActions[type].update(oldName, newName)} // Names are plain text
          onDelete={(name, type) => commonActions[type].delete(name)} // Name is plain text
          isLoading={!isClient}
          // currentUserContext={currentUser} // Audit logging disabled
        />

        <EditableNameList
          title="Item Units"
          description="Manage units of measurement for items."
          itemType="unit"
          items={displayUnits}
          onAdd={(name, type) => commonActions[type].add(name)}
          onUpdate={(oldName, newName, type) => commonActions[type].update(oldName, newName)}
          onDelete={(name, type) => commonActions[type].delete(name)}
          isLoading={!isClient}
          // currentUserContext={currentUser} // Audit logging disabled
        />

        <EditableNameList
          title="Suppliers"
          description="Manage list of suppliers."
          itemType="supplier"
          items={displaySuppliers}
          onAdd={(name, type) => commonActions[type].add(name)}
          onUpdate={(oldName, newName, type) => commonActions[type].update(oldName, newName)}
          onDelete={(name, type) => commonActions[type].delete(name)}
          isLoading={!isClient}
          // currentUserContext={currentUser} // Audit logging disabled
        />
      </div>
    </fm.div>
  );
}

