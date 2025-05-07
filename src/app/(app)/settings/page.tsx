
'use client';

import * as React from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { useToast } from "@/hooks/use-toast";
import { useSettingsStore, useUIStore } from '@/lib/store';

export default function SettingsPage() {
    const { toast } = useToast();
    const {
        categories, addCategory, updateCategory, deleteCategory,
        units, addUnit, updateUnit, deleteUnit,
        suppliers, addSupplier, updateSupplier, deleteSupplier,
    } = useSettingsStore();
    const uiStore = useUIStore();

    // State for form inputs
    const [currentCategoryName, setCurrentCategoryName] = React.useState('');
    const [currentUnitName, setCurrentUnitName] = React.useState('');
    const [currentSupplierName, setCurrentSupplierName] = React.useState('');

    // Derived state for editing
    const categoryAboutToBeDeleted = uiStore.categoryToDeleteName;
    const unitAboutToBeDeleted = uiStore.unitToDeleteName;
    const supplierAboutToBeDeleted = uiStore.supplierToDeleteName;

    React.useEffect(() => {
        if (uiStore.categoryFormDialogMode === 'edit' && uiStore.editingCategoryName) {
            setCurrentCategoryName(uiStore.editingCategoryName);
        } else if (uiStore.isCategoryFormDialogOpen && uiStore.categoryFormDialogMode === 'add') {
             setCurrentCategoryName('');
        }
    }, [uiStore.isCategoryFormDialogOpen, uiStore.editingCategoryName, uiStore.categoryFormDialogMode]);

    React.useEffect(() => {
        if (uiStore.unitFormDialogMode === 'edit' && uiStore.editingUnitName) {
            setCurrentUnitName(uiStore.editingUnitName);
        } else if (uiStore.isUnitFormDialogOpen && uiStore.unitFormDialogMode === 'add') {
            setCurrentUnitName('');
        }
    }, [uiStore.isUnitFormDialogOpen, uiStore.editingUnitName, uiStore.unitFormDialogMode]);

    React.useEffect(() => {
        if (uiStore.supplierFormDialogMode === 'edit' && uiStore.editingSupplierName) {
            setCurrentSupplierName(uiStore.editingSupplierName);
        } else if (uiStore.isSupplierFormDialogOpen && uiStore.supplierFormDialogMode === 'add') {
            setCurrentSupplierName('');
        }
    }, [uiStore.isSupplierFormDialogOpen, uiStore.editingSupplierName, uiStore.supplierFormDialogMode]);


    const handleCategorySubmit = () => {
        const result = uiStore.categoryFormDialogMode === 'add' 
            ? addCategory(currentCategoryName)
            : updateCategory(uiStore.originalCategoryNameForEdit!, currentCategoryName);

        if (result.success) {
            toast({ title: uiStore.categoryFormDialogMode === 'add' ? "Category Added" : "Category Updated", description: result.message || `"${currentCategoryName.trim()}" processed.` });
            uiStore.closeCategoryFormDialog();
        } else {
            toast({ title: "Error", description: result.message, variant: "destructive" });
        }
    };

    const handleUnitSubmit = () => {
        const result = uiStore.unitFormDialogMode === 'add'
            ? addUnit(currentUnitName)
            : updateUnit(uiStore.originalUnitNameForEdit!, currentUnitName);
        
        if (result.success) {
            toast({ title: uiStore.unitFormDialogMode === 'add' ? "Unit Added" : "Unit Updated", description: result.message || `"${currentUnitName.trim()}" processed.` });
            uiStore.closeUnitFormDialog();
        } else {
            toast({ title: "Error", description: result.message, variant: "destructive" });
        }
    };
    
    const handleSupplierSubmit = () => {
        const result = uiStore.supplierFormDialogMode === 'add'
            ? addSupplier(currentSupplierName)
            : updateSupplier(uiStore.originalSupplierNameForEdit!, currentSupplierName);

        if (result.success) {
            toast({ title: uiStore.supplierFormDialogMode === 'add' ? "Supplier Added" : "Supplier Updated", description: result.message || `"${currentSupplierName.trim()}" processed.` });
            uiStore.closeSupplierFormDialog();
        } else {
            toast({ title: "Error", description: result.message, variant: "destructive" });
        }
    };

    const handleDeleteCategoryConfirmation = (category: string) => uiStore.openDeleteCategoryAlertDialog(category);
    const executeDeleteCategory = () => {
        if (categoryAboutToBeDeleted) {
            deleteCategory(categoryAboutToBeDeleted);
            toast({ title: "Category Deleted", description: `"${categoryAboutToBeDeleted}" removed.`, variant: "destructive" });
            uiStore.closeDeleteCategoryAlertDialog();
        }
    };

    const handleDeleteUnitConfirmation = (unit: string) => uiStore.openDeleteUnitAlertDialog(unit);
    const executeDeleteUnit = () => {
        if (unitAboutToBeDeleted) {
            deleteUnit(unitAboutToBeDeleted);
            toast({ title: "Unit Deleted", description: `"${unitAboutToBeDeleted}" removed.`, variant: "destructive" });
            uiStore.closeDeleteUnitAlertDialog();
        }
    };
    
    const handleDeleteSupplierConfirmation = (supplier: string) => uiStore.openDeleteSupplierAlertDialog(supplier);
    const executeDeleteSupplier = () => {
        if (supplierAboutToBeDeleted) {
            deleteSupplier(supplierAboutToBeDeleted);
            toast({ title: "Supplier Deleted", description: `"${supplierAboutToBeDeleted}" removed.`, variant: "destructive" });
            uiStore.closeDeleteSupplierAlertDialog();
        }
    };


    return (
        <>
            <h1 className="text-3xl font-bold mb-6">Settings</h1>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Staff Management Link Card */}
                <Card>
                    <CardHeader>
                        <CardTitle>Manage Staff Members</CardTitle>
                        <CardDescription>Add, edit, or remove staff members.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Users className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                    </CardContent>
                    <CardFooter>
                        <Button asChild className="w-full">
                            <Link href="/settings/staff">Go to Staff Management <ArrowRight className="ml-2 h-4 w-4" /></Link>
                        </Button>
                    </CardFooter>
                </Card>

                {/* Grade Management Link Card */}
                <Card>
                    <CardHeader>
                        <CardTitle>Manage Grades/Classes</CardTitle>
                        <CardDescription>Add, edit, or remove grades or classes.</CardDescription>
                    </CardHeader>
                     <CardContent>
                        <BookOpen className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                    </CardContent>
                    <CardFooter>
                        <Button asChild className="w-full">
                            <Link href="/settings/grades">Go to Grade Management <ArrowRight className="ml-2 h-4 w-4" /></Link>
                        </Button>
                    </CardFooter>
                </Card>
                
                {/* Item Categories Card */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-4">
                        <div>
                            <CardTitle>Item Categories</CardTitle>
                            <CardDescription>Manage categories for inventory items.</CardDescription>
                        </div>
                        <Button onClick={() => uiStore.openCategoryFormDialog('add')} size="sm"><PlusCircle className="mr-2 h-4 w-4" />Add</Button>
                    </CardHeader>
                    <CardContent className="space-y-2 max-h-60 overflow-y-auto pr-2">
                        {categories.length > 0 ? categories.map((cat) => (
                            <div key={cat} className="flex items-center justify-between p-2 border rounded-md bg-muted/50">
                                <span>{cat}</span>
                                <div className="space-x-1">
                                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => uiStore.openCategoryFormDialog('edit', cat)} aria-label={`Edit ${cat}`}>
                                        <Edit className="h-4 w-4" />
                                    </Button>
                                    <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-8 w-8" onClick={() => handleDeleteCategoryConfirmation(cat)} aria-label={`Delete ${cat}`}>
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        )) : <p className="text-sm text-muted-foreground text-center py-4">No categories defined.</p>}
                    </CardContent>
                </Card>

                {/* Item Units Card */}
                <Card>
                     <CardHeader className="flex flex-row items-center justify-between pb-4">
                        <div>
                            <CardTitle>Item Units</CardTitle>
                            <CardDescription>Manage units of measurement for items.</CardDescription>
                        </div>
                        <Button onClick={() => uiStore.openUnitFormDialog('add')} size="sm"><PlusCircle className="mr-2 h-4 w-4" />Add</Button>
                    </CardHeader>
                    <CardContent className="space-y-2 max-h-60 overflow-y-auto pr-2">
                        {units.length > 0 ? units.map((unit) => (
                            <div key={unit} className="flex items-center justify-between p-2 border rounded-md bg-muted/50">
                                <span>{unit}</span>
                                 <div className="space-x-1">
                                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => uiStore.openUnitFormDialog('edit', unit)} aria-label={`Edit ${unit}`}>
                                        <Edit className="h-4 w-4" />
                                    </Button>
                                    <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-8 w-8" onClick={() => handleDeleteUnitConfirmation(unit)} aria-label={`Delete ${unit}`}>
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        )) : <p className="text-sm text-muted-foreground text-center py-4">No units defined.</p>}
                    </CardContent>
                </Card>
                
                {/* Suppliers Card */}
                <Card>
                     <CardHeader className="flex flex-row items-center justify-between pb-4">
                        <div>
                            <CardTitle>Suppliers</CardTitle>
                            <CardDescription>Manage list of suppliers.</CardDescription>
                        </div>
                        <Button onClick={() => uiStore.openSupplierFormDialog('add')} size="sm"><PlusCircle className="mr-2 h-4 w-4" />Add</Button>
                    </CardHeader>
                    <CardContent className="space-y-2 max-h-60 overflow-y-auto pr-2">
                        {suppliers.length > 0 ? suppliers.map((sup) => (
                            <div key={sup} className="flex items-center justify-between p-2 border rounded-md bg-muted/50">
                                <span>{sup}</span>
                                <div className="space-x-1">
                                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => uiStore.openSupplierFormDialog('edit', sup)} aria-label={`Edit ${sup}`}>
                                        <Edit className="h-4 w-4" />
                                    </Button>
                                    <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-8 w-8" onClick={() => handleDeleteSupplierConfirmation(sup)} aria-label={`Delete ${sup}`}>
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        )) : <p className="text-sm text-muted-foreground text-center py-4">No suppliers defined.</p>}
                    </CardContent>
                </Card>
            </div>

            {/* Category Dialog */}
            <Dialog open={uiStore.isCategoryFormDialogOpen} onOpenChange={(isOpen) => isOpen ? uiStore.openCategoryFormDialog(uiStore.categoryFormDialogMode, uiStore.editingCategoryName || undefined) : uiStore.closeCategoryFormDialog()}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{uiStore.categoryFormDialogMode === 'add' ? 'Add New Category' : 'Edit Category'}</DialogTitle>
                        <DialogDescription>
                            {uiStore.categoryFormDialogMode === 'add' ? "Enter the name for the new category." : `Update the name for "${uiStore.originalCategoryNameForEdit}".`}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <Label htmlFor="category-name" className="sr-only">Category Name</Label>
                        <Input id="category-name" value={currentCategoryName} onChange={(e) => setCurrentCategoryName(e.target.value)} placeholder="e.g., Stationery" />
                    </div>
                    <DialogFooter>
                        <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                        <Button onClick={handleCategorySubmit}>{uiStore.categoryFormDialogMode === 'add' ? 'Add Category' : 'Save Changes'}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Unit Dialog */}
            <Dialog open={uiStore.isUnitFormDialogOpen} onOpenChange={(isOpen) => isOpen ? uiStore.openUnitFormDialog(uiStore.unitFormDialogMode, uiStore.editingUnitName || undefined) : uiStore.closeUnitFormDialog()}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{uiStore.unitFormDialogMode === 'add' ? 'Add New Unit' : 'Edit Unit'}</DialogTitle>
                        <DialogDescription>
                            {uiStore.unitFormDialogMode === 'add' ? "Enter the name for the new unit." : `Update the name for "${uiStore.originalUnitNameForEdit}".`}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <Label htmlFor="unit-name" className="sr-only">Unit Name</Label>
                        <Input id="unit-name" value={currentUnitName} onChange={(e) => setCurrentUnitName(e.target.value)} placeholder="e.g., Packets, Boxes" />
                    </div>
                    <DialogFooter>
                        <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                        <Button onClick={handleUnitSubmit}>{uiStore.unitFormDialogMode === 'add' ? 'Add Unit' : 'Save Changes'}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Supplier Dialog */}
             <Dialog open={uiStore.isSupplierFormDialogOpen} onOpenChange={(isOpen) => isOpen ? uiStore.openSupplierFormDialog(uiStore.supplierFormDialogMode, uiStore.editingSupplierName || undefined) : uiStore.closeSupplierFormDialog()}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{uiStore.supplierFormDialogMode === 'add' ? 'Add New Supplier' : 'Edit Supplier'}</DialogTitle>
                        <DialogDescription>
                            {uiStore.supplierFormDialogMode === 'add' ? "Enter the name for the new supplier." : `Update the name for "${uiStore.originalSupplierNameForEdit}".`}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <Label htmlFor="supplier-name" className="sr-only">Supplier Name</Label>
                        <Input id="supplier-name" value={currentSupplierName} onChange={(e) => setCurrentSupplierName(e.target.value)} placeholder="e.g., School Supplies Co." />
                    </div>
                    <DialogFooter>
                        <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                        <Button onClick={handleSupplierSubmit}>{uiStore.supplierFormDialogMode === 'add' ? 'Add Supplier' : 'Save Changes'}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>


            {/* AlertDialogs for Deletions */}
            {categoryAboutToBeDeleted && (
                <AlertDialog open={uiStore.isDeleteCategoryAlertDialogOpen} onOpenChange={(isOpen) => isOpen ? uiStore.openDeleteCategoryAlertDialog(uiStore.categoryToDeleteName!) : uiStore.closeDeleteCategoryAlertDialog()}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Deleting category "{categoryAboutToBeDeleted}" might affect existing items. This action cannot be undone.
                        </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => uiStore.closeDeleteCategoryAlertDialog()}>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={executeDeleteCategory} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                            Delete
                        </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
            {unitAboutToBeDeleted && (
                <AlertDialog open={uiStore.isDeleteUnitAlertDialogOpen} onOpenChange={(isOpen) => isOpen ? uiStore.openDeleteUnitAlertDialog(uiStore.unitToDeleteName!) : uiStore.closeDeleteUnitAlertDialog()}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Deleting unit "{unitAboutToBeDeleted}" might affect existing items. This action cannot be undone.
                        </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => uiStore.closeDeleteUnitAlertDialog()}>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={executeDeleteUnit} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                            Delete
                        </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
            {supplierAboutToBeDeleted && (
                 <AlertDialog open={uiStore.isDeleteSupplierAlertDialogOpen} onOpenChange={(isOpen) => isOpen ? uiStore.openDeleteSupplierAlertDialog(uiStore.supplierToDeleteName!) : uiStore.closeDeleteSupplierAlertDialog()}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Deleting supplier "{supplierAboutToBeDeleted}" might affect purchase order records. This action cannot be undone.
                        </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => uiStore.closeDeleteSupplierAlertDialog()}>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={executeDeleteSupplier} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                            Delete
                        </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
        </>
    );
}
