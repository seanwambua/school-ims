
'use client';

import * as React from 'react';
import Link from 'next/link'; // Import Link
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PlusCircle, Trash2, ArrowRight, Users, BookOpen } from "lucide-react"; // Added Users, BookOpen, ArrowRight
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
import { useToast } from "@/hooks/use-toast";
import { useSettingsStore } from '@/lib/store';

export default function SettingsPage() {
    const { toast } = useToast();
    const {
        categories, addCategory, deleteCategory,
        units, addUnit, deleteUnit,
        suppliers, addSupplier, deleteSupplier,
    } = useSettingsStore();

    const [newCategory, setNewCategory] = React.useState<string>('');
    const [newUnit, setNewUnit] = React.useState<string>('');
    const [newSupplier, setNewSupplier] = React.useState<string>('');

    const [categoryToDelete, setCategoryToDelete] = React.useState<string | null>(null);
    const [unitToDelete, setUnitToDelete] = React.useState<string | null>(null);
    const [supplierToDelete, setSupplierToDelete] = React.useState<string | null>(null);


    const handleAddCategorySubmit = () => {
        if (newCategory.trim()) {
            if (categories.includes(newCategory.trim())) {
                toast({ title: "Duplicate Category", description: "This category already exists.", variant: "destructive" });
            } else {
                addCategory(newCategory.trim());
                toast({ title: "Category Added", description: `"${newCategory.trim()}" added.` });
                setNewCategory('');
            }
        } else {
             toast({ title: "Invalid Category", description: "Category name cannot be empty.", variant: "destructive" });
        }
    };
    const handleDeleteCategoryConfirmation = (category: string) => {
        setCategoryToDelete(category);
    };
    const executeDeleteCategory = () => {
        if (categoryToDelete) {
            deleteCategory(categoryToDelete);
            toast({ title: "Category Deleted", description: `"${categoryToDelete}" removed.` });
            setCategoryToDelete(null);
        }
    };

    const handleAddUnitSubmit = () => {
        if (newUnit.trim()) {
             if (units.includes(newUnit.trim())) {
                toast({ title: "Duplicate Unit", description: "This unit already exists.", variant: "destructive" });
            } else {
                addUnit(newUnit.trim());
                toast({ title: "Unit Added", description: `"${newUnit.trim()}" added.` });
                setNewUnit('');
            }
        } else {
             toast({ title: "Invalid Unit", description: "Unit name cannot be empty.", variant: "destructive" });
        }
    };
    const handleDeleteUnitConfirmation = (unit: string) => {
        setUnitToDelete(unit);
    };
    const executeDeleteUnit = () => {
        if (unitToDelete) {
            deleteUnit(unitToDelete);
            toast({ title: "Unit Deleted", description: `"${unitToDelete}" removed.` });
            setUnitToDelete(null);
        }
    };
    
    const handleAddSupplierSubmit = () => {
        if (newSupplier.trim()) {
            if (suppliers.includes(newSupplier.trim())) {
                toast({ title: "Duplicate Supplier", description: "This supplier already exists.", variant: "destructive" });
            } else {
                addSupplier(newSupplier.trim());
                toast({ title: "Supplier Added", description: `"${newSupplier.trim()}" added.` });
                setNewSupplier('');
            }
        } else {
             toast({ title: "Invalid Supplier", description: "Supplier name cannot be empty.", variant: "destructive" });
        }
    };
    const handleDeleteSupplierConfirmation = (supplier: string) => {
        setSupplierToDelete(supplier);
    };
    const executeDeleteSupplier = () => {
        if (supplierToDelete) {
            deleteSupplier(supplierToDelete);
            toast({ title: "Supplier Deleted", description: `"${supplierToDelete}" removed.` });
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
                
                <Card>
                    <CardHeader>
                        <CardTitle>Item Categories</CardTitle>
                        <CardDescription>Manage categories for inventory items.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex gap-2">
                            <Input
                                placeholder="New category name"
                                value={newCategory}
                                onChange={(e) => setNewCategory(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleAddCategorySubmit()}
                            />
                            <Button onClick={handleAddCategorySubmit} size="icon" aria-label="Add Category">
                                <PlusCircle className="h-4 w-4" />
                            </Button>
                        </div>
                        <div className="max-h-60 overflow-y-auto pr-2 space-y-2">
                            {categories.map((cat) => (
                                <div key={cat} className="flex items-center justify-between p-2 border rounded-md bg-muted/50">
                                    <span>{cat}</span>
                                    <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-8 w-8" onClick={() => handleDeleteCategoryConfirmation(cat)}>
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            ))}
                             {categories.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No categories defined.</p>}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Item Units</CardTitle>
                        <CardDescription>Manage units of measurement for items.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex gap-2">
                            <Input
                                placeholder="New unit name (e.g., packets)"
                                value={newUnit}
                                onChange={(e) => setNewUnit(e.target.value)}
                                 onKeyDown={(e) => e.key === 'Enter' && handleAddUnitSubmit()}
                            />
                            <Button onClick={handleAddUnitSubmit} size="icon" aria-label="Add Unit">
                                <PlusCircle className="h-4 w-4" />
                            </Button>
                        </div>
                        <div className="max-h-60 overflow-y-auto pr-2 space-y-2">
                            {units.map((unit) => (
                                <div key={unit} className="flex items-center justify-between p-2 border rounded-md bg-muted/50">
                                    <span>{unit}</span>
                                    <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-8 w-8" onClick={() => handleDeleteUnitConfirmation(unit)}>
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            ))}
                            {units.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No units defined.</p>}
                        </div>
                    </CardContent>
                </Card>
                
                <Card>
                    <CardHeader>
                        <CardTitle>Suppliers</CardTitle>
                        <CardDescription>Manage list of suppliers.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex gap-2">
                            <Input
                                placeholder="New supplier name"
                                value={newSupplier}
                                onChange={(e) => setNewSupplier(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleAddSupplierSubmit()}
                            />
                            <Button onClick={handleAddSupplierSubmit} size="icon" aria-label="Add Supplier">
                                <PlusCircle className="h-4 w-4" />
                            </Button>
                        </div>
                        <div className="max-h-60 overflow-y-auto pr-2 space-y-2">
                            {suppliers.map((sup) => (
                                <div key={sup} className="flex items-center justify-between p-2 border rounded-md bg-muted/50">
                                    <span>{sup}</span>
                                    <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-8 w-8" onClick={() => handleDeleteSupplierConfirmation(sup)}>
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            ))}
                             {suppliers.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No suppliers defined.</p>}
                        </div>
                    </CardContent>
                </Card>
            </div>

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
