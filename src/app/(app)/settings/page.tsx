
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
import { useSettingsStore } from '@/lib/store';

type DialogMode = 'add' | 'edit';

export default function SettingsPage() {
    const { toast } = useToast();
    const {
        categories, addCategory, updateCategory, deleteCategory,
        units, addUnit, updateUnit, deleteUnit,
        suppliers, addSupplier, updateSupplier, deleteSupplier,
    } = useSettingsStore();

    // State for form inputs and dialogs
    const [currentCategoryName, setCurrentCategoryName] = React.useState('');
    const [isCategoryFormDialogOpen, setIsCategoryFormDialogOpen] = React.useState(false);
    const [editingCategoryName, setEditingCategoryName] = React.useState<string | null>(null);
    const [originalCategoryNameForEdit, setOriginalCategoryNameForEdit] = React.useState<string | null>(null);
    const [categoryFormDialogMode, setCategoryFormDialogMode] = React.useState<DialogMode>('add');
    const [isDeleteCategoryAlertDialogOpen, setIsDeleteCategoryAlertDialogOpen] = React.useState(false);
    const [categoryToDeleteName, setCategoryToDeleteName] = React.useState<string | null>(null);

    const [currentUnitName, setCurrentUnitName] = React.useState('');
    const [isUnitFormDialogOpen, setIsUnitFormDialogOpen] = React.useState(false);
    const [editingUnitName, setEditingUnitName] = React.useState<string | null>(null);
    const [originalUnitNameForEdit, setOriginalUnitNameForEdit] = React.useState<string | null>(null);
    const [unitFormDialogMode, setUnitFormDialogMode] = React.useState<DialogMode>('add');
    const [isDeleteUnitAlertDialogOpen, setIsDeleteUnitAlertDialogOpen] = React.useState(false);
    const [unitToDeleteName, setUnitToDeleteName] = React.useState<string | null>(null);

    const [currentSupplierName, setCurrentSupplierName] = React.useState('');
    const [isSupplierFormDialogOpen, setIsSupplierFormDialogOpen] = React.useState(false);
    const [editingSupplierName, setEditingSupplierName] = React.useState<string | null>(null);
    const [originalSupplierNameForEdit, setOriginalSupplierNameForEdit] = React.useState<string | null>(null);
    const [supplierFormDialogMode, setSupplierFormDialogMode] = React.useState<DialogMode>('add');
    const [isDeleteSupplierAlertDialogOpen, setIsDeleteSupplierAlertDialogOpen] = React.useState(false);
    const [supplierToDeleteName, setSupplierToDeleteName] = React.useState<string | null>(null);


    const openCategoryFormDialog = (mode: DialogMode, categoryName?: string) => {
        setCategoryFormDialogMode(mode);
        setCurrentCategoryName(categoryName || '');
        setEditingCategoryName(categoryName || null);
        setOriginalCategoryNameForEdit(categoryName || null);
        setIsCategoryFormDialogOpen(true);
    };
    const closeCategoryFormDialog = () => {
        setIsCategoryFormDialogOpen(false);
        setCurrentCategoryName('');
        setEditingCategoryName(null);
        setOriginalCategoryNameForEdit(null);
    };

    const handleCategorySubmit = () => {
        const result = categoryFormDialogMode === 'add' 
            ? addCategory(currentCategoryName)
            : updateCategory(originalCategoryNameForEdit!, currentCategoryName);

        if (result.success) {
            toast({ title: categoryFormDialogMode === 'add' ? "Category Added" : "Category Updated", description: result.message || `"${currentCategoryName.trim()}" processed.` });
            closeCategoryFormDialog();
        } else {
            toast({ title: "Error", description: result.message, variant: "destructive" });
        }
    };
    const handleDeleteCategoryConfirmation = (category: string) => {
        setCategoryToDeleteName(category);
        setIsDeleteCategoryAlertDialogOpen(true);
    };
    const executeDeleteCategory = () => {
        if (categoryToDeleteName) {
            deleteCategory(categoryToDeleteName);
            toast({ title: "Category Deleted", description: `"${categoryToDeleteName}" removed.`, variant: "destructive" });
            setIsDeleteCategoryAlertDialogOpen(false);
            setCategoryToDeleteName(null);
        }
    };

    const openUnitFormDialog = (mode: DialogMode, unitName?: string) => {
        setUnitFormDialogMode(mode);
        setCurrentUnitName(unitName || '');
        setEditingUnitName(unitName || null);
        setOriginalUnitNameForEdit(unitName || null);
        setIsUnitFormDialogOpen(true);
    };
    const closeUnitFormDialog = () => {
        setIsUnitFormDialogOpen(false);
        setCurrentUnitName('');
        setEditingUnitName(null);
        setOriginalUnitNameForEdit(null);
    };

    const handleUnitSubmit = () => {
        const result = unitFormDialogMode === 'add'
            ? addUnit(currentUnitName)
            : updateUnit(originalUnitNameForEdit!, currentUnitName);
        
        if (result.success) {
            toast({ title: unitFormDialogMode === 'add' ? "Unit Added" : "Unit Updated", description: result.message || `"${currentUnitName.trim()}" processed.` });
            closeUnitFormDialog();
        } else {
            toast({ title: "Error", description: result.message, variant: "destructive" });
        }
    };
    const handleDeleteUnitConfirmation = (unit: string) => {
        setUnitToDeleteName(unit);
        setIsDeleteUnitAlertDialogOpen(true);
    };
    const executeDeleteUnit = () => {
        if (unitToDeleteName) {
            deleteUnit(unitToDeleteName);
            toast({ title: "Unit Deleted", description: `"${unitToDeleteName}" removed.`, variant: "destructive" });
            setIsDeleteUnitAlertDialogOpen(false);
            setUnitToDeleteName(null);
        }
    };

    const openSupplierFormDialog = (mode: DialogMode, supplierName?: string) => {
        setSupplierFormDialogMode(mode);
        setCurrentSupplierName(supplierName || '');
        setEditingSupplierName(supplierName || null);
        setOriginalSupplierNameForEdit(supplierName || null);
        setIsSupplierFormDialogOpen(true);
    };
    const closeSupplierFormDialog = () => {
        setIsSupplierFormDialogOpen(false);
        setCurrentSupplierName('');
        setEditingSupplierName(null);
        setOriginalSupplierNameForEdit(null);
    };

    const handleSupplierSubmit = () => {
        const result = supplierFormDialogMode === 'add'
            ? addSupplier(currentSupplierName)
            : updateSupplier(originalSupplierNameForEdit!, currentSupplierName);

        if (result.success) {
            toast({ title: supplierFormDialogMode === 'add' ? "Supplier Added" : "Supplier Updated", description: result.message || `"${currentSupplierName.trim()}" processed.` });
            closeSupplierFormDialog();
        } else {
            toast({ title: "Error", description: result.message, variant: "destructive" });
        }
    };
    const handleDeleteSupplierConfirmation = (supplier: string) => {
        setSupplierToDeleteName(supplier);
        setIsDeleteSupplierAlertDialogOpen(true);
    };
    const executeDeleteSupplier = () => {
        if (supplierToDeleteName) {
            deleteSupplier(supplierToDeleteName);
            toast({ title: "Supplier Deleted", description: `"${supplierToDeleteName}" removed.`, variant: "destructive" });
            setIsDeleteSupplierAlertDialogOpen(false);
            setSupplierToDeleteName(null);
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
                        <Button onClick={() => openCategoryFormDialog('add')} size="sm"><PlusCircle className="mr-2 h-4 w-4" />Add</Button>
                    </CardHeader>
                    <CardContent className="space-y-2 max-h-60 overflow-y-auto pr-2">
                        {categories.length > 0 ? categories.map((cat) => (
                            <div key={cat} className="flex items-center justify-between p-2 border rounded-md bg-muted/50">
                                <span>{cat}</span>
                                <div className="space-x-1">
                                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openCategoryFormDialog('edit', cat)} aria-label={`Edit ${cat}`}>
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
                        <Button onClick={() => openUnitFormDialog('add')} size="sm"><PlusCircle className="mr-2 h-4 w-4" />Add</Button>
                    </CardHeader>
                    <CardContent className="space-y-2 max-h-60 overflow-y-auto pr-2">
                        {units.length > 0 ? units.map((unit) => (
                            <div key={unit} className="flex items-center justify-between p-2 border rounded-md bg-muted/50">
                                <span>{unit}</span>
                                 <div className="space-x-1">
                                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openUnitFormDialog('edit', unit)} aria-label={`Edit ${unit}`}>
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
                        <Button onClick={() => openSupplierFormDialog('add')} size="sm"><PlusCircle className="mr-2 h-4 w-4" />Add</Button>
                    </CardHeader>
                    <CardContent className="space-y-2 max-h-60 overflow-y-auto pr-2">
                        {suppliers.length > 0 ? suppliers.map((sup) => (
                            <div key={sup} className="flex items-center justify-between p-2 border rounded-md bg-muted/50">
                                <span>{sup}</span>
                                <div className="space-x-1">
                                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openSupplierFormDialog('edit', sup)} aria-label={`Edit ${sup}`}>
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
            <Dialog open={isCategoryFormDialogOpen} onOpenChange={(isOpen) => {if (!isOpen) closeCategoryFormDialog(); else setIsCategoryFormDialogOpen(true);}}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{categoryFormDialogMode === 'add' ? 'Add New Category' : 'Edit Category'}</DialogTitle>
                        <DialogDescription>
                            {categoryFormDialogMode === 'add' ? "Enter the name for the new category." : `Update the name for "${originalCategoryNameForEdit}".`}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <Label htmlFor="category-name" className="sr-only">Category Name</Label>
                        <Input id="category-name" value={currentCategoryName} onChange={(e) => setCurrentCategoryName(e.target.value)} placeholder="e.g., Stationery" />
                    </div>
                    <DialogFooter>
                        <DialogClose asChild><Button variant="outline" onClick={closeCategoryFormDialog}>Cancel</Button></DialogClose>
                        <Button onClick={handleCategorySubmit}>{categoryFormDialogMode === 'add' ? 'Add Category' : 'Save Changes'}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Unit Dialog */}
            <Dialog open={isUnitFormDialogOpen} onOpenChange={(isOpen) => {if(!isOpen) closeUnitFormDialog(); else setIsUnitFormDialogOpen(true);}}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{unitFormDialogMode === 'add' ? 'Add New Unit' : 'Edit Unit'}</DialogTitle>
                        <DialogDescription>
                            {unitFormDialogMode === 'add' ? "Enter the name for the new unit." : `Update the name for "${originalUnitNameForEdit}".`}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <Label htmlFor="unit-name" className="sr-only">Unit Name</Label>
                        <Input id="unit-name" value={currentUnitName} onChange={(e) => setCurrentUnitName(e.target.value)} placeholder="e.g., Packets, Boxes" />
                    </div>
                    <DialogFooter>
                        <DialogClose asChild><Button variant="outline" onClick={closeUnitFormDialog}>Cancel</Button></DialogClose>
                        <Button onClick={handleUnitSubmit}>{unitFormDialogMode === 'add' ? 'Add Unit' : 'Save Changes'}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Supplier Dialog */}
             <Dialog open={isSupplierFormDialogOpen} onOpenChange={(isOpen) => {if(!isOpen) closeSupplierFormDialog(); else setIsSupplierFormDialogOpen(true);}}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{supplierFormDialogMode === 'add' ? 'Add New Supplier' : 'Edit Supplier'}</DialogTitle>
                        <DialogDescription>
                            {supplierFormDialogMode === 'add' ? "Enter the name for the new supplier." : `Update the name for "${originalSupplierNameForEdit}".`}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <Label htmlFor="supplier-name" className="sr-only">Supplier Name</Label>
                        <Input id="supplier-name" value={currentSupplierName} onChange={(e) => setCurrentSupplierName(e.target.value)} placeholder="e.g., School Supplies Co." />
                    </div>
                    <DialogFooter>
                        <DialogClose asChild><Button variant="outline" onClick={closeSupplierFormDialog}>Cancel</Button></DialogClose>
                        <Button onClick={handleSupplierSubmit}>{supplierFormDialogMode === 'add' ? 'Add Supplier' : 'Save Changes'}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>


            {/* AlertDialogs for Deletions */}
            {categoryToDeleteName && (
                <AlertDialog open={isDeleteCategoryAlertDialogOpen} onOpenChange={(isOpen) => {setIsDeleteCategoryAlertDialogOpen(isOpen); if(!isOpen) setCategoryToDeleteName(null);}}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Deleting category "{categoryToDeleteName}" might affect existing items. This action cannot be undone.
                        </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => {setIsDeleteCategoryAlertDialogOpen(false); setCategoryToDeleteName(null);}}>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={executeDeleteCategory} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                            Delete
                        </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
            {unitToDeleteName && (
                <AlertDialog open={isDeleteUnitAlertDialogOpen} onOpenChange={(isOpen) => {setIsDeleteUnitAlertDialogOpen(isOpen); if(!isOpen) setUnitToDeleteName(null);}}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Deleting unit "{unitToDeleteName}" might affect existing items. This action cannot be undone.
                        </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => {setIsDeleteUnitAlertDialogOpen(false); setUnitToDeleteName(null);}}>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={executeDeleteUnit} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                            Delete
                        </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
            {supplierToDeleteName && (
                 <AlertDialog open={isDeleteSupplierAlertDialogOpen} onOpenChange={(isOpen) => {setIsDeleteSupplierAlertDialogOpen(isOpen); if(!isOpen) setSupplierToDeleteName(null);}}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Deleting supplier "{supplierToDeleteName}" might affect purchase order records. This action cannot be undone.
                        </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => {setIsDeleteSupplierAlertDialogOpen(false); setSupplierToDeleteName(null);}}>Cancel</AlertDialogCancel>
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
