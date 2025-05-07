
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
  DialogTrigger,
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

    // State for Category Dialog
    const [isCategoryDialogOpen, setIsCategoryDialogOpen] = React.useState(false);
    const [categoryDialogMode, setCategoryDialogMode] = React.useState<DialogMode>('add');
    const [currentCategoryName, setCurrentCategoryName] = React.useState('');
    const [originalCategoryName, setOriginalCategoryName] = React.useState('');

    // State for Unit Dialog
    const [isUnitDialogOpen, setIsUnitDialogOpen] = React.useState(false);
    const [unitDialogMode, setUnitDialogMode] = React.useState<DialogMode>('add');
    const [currentUnitName, setCurrentUnitName] = React.useState('');
    const [originalUnitName, setOriginalUnitName] = React.useState('');

    // State for Supplier Dialog
    const [isSupplierDialogOpen, setIsSupplierDialogOpen] = React.useState(false);
    const [supplierDialogMode, setSupplierDialogMode] = React.useState<DialogMode>('add');
    const [currentSupplierName, setCurrentSupplierName] = React.useState('');
    const [originalSupplierName, setOriginalSupplierName] = React.useState('');
    
    // State for Deletion Confirmations
    const [categoryToDelete, setCategoryToDelete] = React.useState<string | null>(null);
    const [unitToDelete, setUnitToDelete] = React.useState<string | null>(null);
    const [supplierToDelete, setSupplierToDelete] = React.useState<string | null>(null);

    const openDialog = (
        type: 'category' | 'unit' | 'supplier', 
        mode: DialogMode, 
        name: string = ''
    ) => {
        if (type === 'category') {
            setCategoryDialogMode(mode);
            setCurrentCategoryName(name);
            if (mode === 'edit') setOriginalCategoryName(name);
            setIsCategoryDialogOpen(true);
        } else if (type === 'unit') {
            setUnitDialogMode(mode);
            setCurrentUnitName(name);
            if (mode === 'edit') setOriginalUnitName(name);
            setIsUnitDialogOpen(true);
        } else if (type === 'supplier') {
            setSupplierDialogMode(mode);
            setCurrentSupplierName(name);
            if (mode === 'edit') setOriginalSupplierName(name);
            setIsSupplierDialogOpen(true);
        }
    };

    const handleCategorySubmit = () => {
        const result = categoryDialogMode === 'add' 
            ? addCategory(currentCategoryName)
            : updateCategory(originalCategoryName, currentCategoryName);

        if (result.success) {
            toast({ title: categoryDialogMode === 'add' ? "Category Added" : "Category Updated", description: result.message || `"${currentCategoryName.trim()}" processed.` });
            setIsCategoryDialogOpen(false);
        } else {
            toast({ title: "Error", description: result.message, variant: "destructive" });
        }
    };

    const handleUnitSubmit = () => {
        const result = unitDialogMode === 'add'
            ? addUnit(currentUnitName)
            : updateUnit(originalUnitName, currentUnitName);
        
        if (result.success) {
            toast({ title: unitDialogMode === 'add' ? "Unit Added" : "Unit Updated", description: result.message || `"${currentUnitName.trim()}" processed.` });
            setIsUnitDialogOpen(false);
        } else {
            toast({ title: "Error", description: result.message, variant: "destructive" });
        }
    };
    
    const handleSupplierSubmit = () => {
        const result = supplierDialogMode === 'add'
            ? addSupplier(currentSupplierName)
            : updateSupplier(originalSupplierName, currentSupplierName);

        if (result.success) {
            toast({ title: supplierDialogMode === 'add' ? "Supplier Added" : "Supplier Updated", description: result.message || `"${currentSupplierName.trim()}" processed.` });
            setIsSupplierDialogOpen(false);
        } else {
            toast({ title: "Error", description: result.message, variant: "destructive" });
        }
    };

    const handleDeleteCategoryConfirmation = (category: string) => setCategoryToDelete(category);
    const executeDeleteCategory = () => {
        if (categoryToDelete) {
            deleteCategory(categoryToDelete);
            toast({ title: "Category Deleted", description: `"${categoryToDelete}" removed.`, variant: "destructive" });
            setCategoryToDelete(null);
        }
    };

    const handleDeleteUnitConfirmation = (unit: string) => setUnitToDelete(unit);
    const executeDeleteUnit = () => {
        if (unitToDelete) {
            deleteUnit(unitToDelete);
            toast({ title: "Unit Deleted", description: `"${unitToDelete}" removed.`, variant: "destructive" });
            setUnitToDelete(null);
        }
    };
    
    const handleDeleteSupplierConfirmation = (supplier: string) => setSupplierToDelete(supplier);
    const executeDeleteSupplier = () => {
        if (supplierToDelete) {
            deleteSupplier(supplierToDelete);
            toast({ title: "Supplier Deleted", description: `"${supplierToDelete}" removed.`, variant: "destructive" });
            setSupplierToDelete(null);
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
                        <Button onClick={() => openDialog('category', 'add')} size="sm"><PlusCircle className="mr-2 h-4 w-4" />Add</Button>
                    </CardHeader>
                    <CardContent className="space-y-2 max-h-60 overflow-y-auto pr-2">
                        {categories.length > 0 ? categories.map((cat) => (
                            <div key={cat} className="flex items-center justify-between p-2 border rounded-md bg-muted/50">
                                <span>{cat}</span>
                                <div className="space-x-1">
                                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openDialog('category', 'edit', cat)} aria-label={`Edit ${cat}`}>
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
                        <Button onClick={() => openDialog('unit', 'add')} size="sm"><PlusCircle className="mr-2 h-4 w-4" />Add</Button>
                    </CardHeader>
                    <CardContent className="space-y-2 max-h-60 overflow-y-auto pr-2">
                        {units.length > 0 ? units.map((unit) => (
                            <div key={unit} className="flex items-center justify-between p-2 border rounded-md bg-muted/50">
                                <span>{unit}</span>
                                 <div className="space-x-1">
                                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openDialog('unit', 'edit', unit)} aria-label={`Edit ${unit}`}>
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
                        <Button onClick={() => openDialog('supplier', 'add')} size="sm"><PlusCircle className="mr-2 h-4 w-4" />Add</Button>
                    </CardHeader>
                    <CardContent className="space-y-2 max-h-60 overflow-y-auto pr-2">
                        {suppliers.length > 0 ? suppliers.map((sup) => (
                            <div key={sup} className="flex items-center justify-between p-2 border rounded-md bg-muted/50">
                                <span>{sup}</span>
                                <div className="space-x-1">
                                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openDialog('supplier', 'edit', sup)} aria-label={`Edit ${sup}`}>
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
            <Dialog open={isCategoryDialogOpen} onOpenChange={setIsCategoryDialogOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{categoryDialogMode === 'add' ? 'Add New Category' : 'Edit Category'}</DialogTitle>
                        <DialogDescription>
                            {categoryDialogMode === 'add' ? "Enter the name for the new category." : `Update the name for "${originalCategoryName}".`}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <Label htmlFor="category-name" className="sr-only">Category Name</Label>
                        <Input id="category-name" value={currentCategoryName} onChange={(e) => setCurrentCategoryName(e.target.value)} placeholder="e.g., Stationery" />
                    </div>
                    <DialogFooter>
                        <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                        <Button onClick={handleCategorySubmit}>{categoryDialogMode === 'add' ? 'Add Category' : 'Save Changes'}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Unit Dialog */}
            <Dialog open={isUnitDialogOpen} onOpenChange={setIsUnitDialogOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{unitDialogMode === 'add' ? 'Add New Unit' : 'Edit Unit'}</DialogTitle>
                        <DialogDescription>
                            {unitDialogMode === 'add' ? "Enter the name for the new unit." : `Update the name for "${originalUnitName}".`}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <Label htmlFor="unit-name" className="sr-only">Unit Name</Label>
                        <Input id="unit-name" value={currentUnitName} onChange={(e) => setCurrentUnitName(e.target.value)} placeholder="e.g., Packets, Boxes" />
                    </div>
                    <DialogFooter>
                        <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                        <Button onClick={handleUnitSubmit}>{unitDialogMode === 'add' ? 'Add Unit' : 'Save Changes'}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Supplier Dialog */}
             <Dialog open={isSupplierDialogOpen} onOpenChange={setIsSupplierDialogOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{supplierDialogMode === 'add' ? 'Add New Supplier' : 'Edit Supplier'}</DialogTitle>
                        <DialogDescription>
                            {supplierDialogMode === 'add' ? "Enter the name for the new supplier." : `Update the name for "${originalSupplierName}".`}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <Label htmlFor="supplier-name" className="sr-only">Supplier Name</Label>
                        <Input id="supplier-name" value={currentSupplierName} onChange={(e) => setCurrentSupplierName(e.target.value)} placeholder="e.g., School Supplies Co." />
                    </div>
                    <DialogFooter>
                        <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                        <Button onClick={handleSupplierSubmit}>{supplierDialogMode === 'add' ? 'Add Supplier' : 'Save Changes'}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>


            {/* AlertDialogs for Deletions */}
            {categoryToDelete && (
                <AlertDialog open={!!categoryToDelete} onOpenChange={(open) => { if (!open) setCategoryToDelete(null); }}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Deleting category "{categoryToDelete}" might affect existing items. This action cannot be undone.
                        </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setCategoryToDelete(null)}>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={executeDeleteCategory} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                            Delete
                        </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
            {unitToDelete && (
                <AlertDialog open={!!unitToDelete} onOpenChange={(open) => { if (!open) setUnitToDelete(null); }}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Deleting unit "{unitToDelete}" might affect existing items. This action cannot be undone.
                        </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setUnitToDelete(null)}>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={executeDeleteUnit} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                            Delete
                        </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
            {supplierToDelete && (
                 <AlertDialog open={!!supplierToDelete} onOpenChange={(open) => { if (!open) setSupplierToDelete(null); }}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Deleting supplier "{supplierToDelete}" might affect purchase order records. This action cannot be undone.
                        </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setSupplierToDelete(null)}>Cancel</AlertDialogCancel>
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
