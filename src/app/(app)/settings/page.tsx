
'use client';

import * as React from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PlusCircle, Trash2, Save, Edit } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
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
import type { StaffMember, Grade } from '@/lib/types';

export default function SettingsPage() {
    const { toast } = useToast();
    const {
        categories, addCategory, deleteCategory,
        units, addUnit, deleteUnit,
        staffMembers, addStaffMember, updateStaffMember, deleteStaffMember, getStaffMemberById,
        grades, addGrade, updateGrade, deleteGrade, getGradeById,
        suppliers, addSupplier, deleteSupplier,
    } = useSettingsStore();

    const [newCategory, setNewCategory] = React.useState<string>('');
    const [newUnit, setNewUnit] = React.useState<string>('');
    const [newSupplier, setNewSupplier] = React.useState<string>('');

    // State for Add/Edit Staff Dialog
    const [isStaffDialogOpen, setIsStaffDialogOpen] = React.useState(false);
    const [editingStaff, setEditingStaff] = React.useState<StaffMember | undefined>(undefined);
    const [staffName, setStaffName] = React.useState('');
    const [staffRole, setStaffRole] = React.useState('');

    // State for Add/Edit Grade Dialog
    const [isGradeDialogOpen, setIsGradeDialogOpen] = React.useState(false);
    const [editingGrade, setEditingGrade] = React.useState<Grade | undefined>(undefined);
    const [gradeName, setGradeName] = React.useState('');


    // --- Handlers ---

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
    const handleDeleteCategorySubmit = (categoryToDelete: string) => {
        deleteCategory(categoryToDelete);
        toast({ title: "Category Deleted", description: `"${categoryToDelete}" removed.` });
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
    const handleDeleteUnitSubmit = (unitToDelete: string) => {
        deleteUnit(unitToDelete);
        toast({ title: "Unit Deleted", description: `"${unitToDelete}" removed.` });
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
    const handleDeleteSupplierSubmit = (supplierToDelete: string) => {
        deleteSupplier(supplierToDelete);
        toast({ title: "Supplier Deleted", description: `"${supplierToDelete}" removed.` });
    };

    // Staff Dialog Handlers
    const openStaffDialog = (staffId?: string) => {
        if (staffId) {
            const staff = getStaffMemberById(staffId);
            if (staff) {
                setEditingStaff(staff);
                setStaffName(staff.name);
                setStaffRole(staff.role);
            }
        } else {
            setEditingStaff(undefined);
            setStaffName('');
            setStaffRole('');
        }
        setIsStaffDialogOpen(true);
    };

    const handleStaffDialogSubmit = () => {
        if (!staffName.trim() || !staffRole.trim()) {
            toast({ title: "Invalid Input", description: "Staff name and role cannot be empty.", variant: "destructive" });
            return;
        }
        if (editingStaff) {
            updateStaffMember({ ...editingStaff, name: staffName.trim(), role: staffRole.trim() });
            toast({ title: "Staff Updated", description: `"${staffName.trim()}" updated.` });
        } else {
            addStaffMember({ name: staffName.trim(), role: staffRole.trim() });
            toast({ title: "Staff Added", description: `"${staffName.trim()}" added.` });
        }
        setIsStaffDialogOpen(false);
    };
     const handleDeleteStaffSubmit = (staffId: string) => {
        const staffToDelete = getStaffMemberById(staffId);
        deleteStaffMember(staffId);
        toast({ title: "Staff Deleted", description: `"${staffToDelete?.name}" removed.` });
    };


    // Grade Dialog Handlers
    const openGradeDialog = (gradeId?: string) => {
        if (gradeId) {
            const grade = getGradeById(gradeId);
            if (grade) {
                setEditingGrade(grade);
                setGradeName(grade.name);
            }
        } else {
            setEditingGrade(undefined);
            setGradeName('');
        }
        setIsGradeDialogOpen(true);
    };

    const handleGradeDialogSubmit = () => {
        if (!gradeName.trim()) {
            toast({ title: "Invalid Input", description: "Grade name cannot be empty.", variant: "destructive" });
            return;
        }
        if (editingGrade) {
            updateGrade({ ...editingGrade, name: gradeName.trim() });
            toast({ title: "Grade Updated", description: `"${gradeName.trim()}" updated.` });
        } else {
            addGrade({ name: gradeName.trim() });
            toast({ title: "Grade Added", description: `"${gradeName.trim()}" added.` });
        }
        setIsGradeDialogOpen(false);
    };
    const handleDeleteGradeSubmit = (gradeId: string) => {
        const gradeToDelete = getGradeById(gradeId);
        deleteGrade(gradeId);
        toast({ title: "Grade Deleted", description: `"${gradeToDelete?.name}" removed.` });
    };


    return (
        <>
            <h1 className="text-3xl font-bold mb-6">Settings</h1>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Item Categories */}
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
                                     <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-8 w-8">
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                Deleting category "{cat}" might affect existing items. This action cannot be undone.
                                            </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => handleDeleteCategorySubmit(cat)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                                Delete
                                            </AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                     </AlertDialog>
                                </div>
                            ))}
                             {categories.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No categories defined.</p>}
                        </div>
                    </CardContent>
                </Card>

                {/* Item Units */}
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
                                     <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-8 w-8">
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                Deleting unit "{unit}" might affect existing items. This action cannot be undone.
                                            </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => handleDeleteUnitSubmit(unit)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                                Delete
                                            </AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                     </AlertDialog>
                                </div>
                            ))}
                            {units.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No units defined.</p>}
                        </div>
                    </CardContent>
                </Card>

                 {/* Staff Members */}
                <Card className="lg:col-span-2"> {/* Spanning 2 columns on large screens */}
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>Staff Members</CardTitle>
                            <CardDescription>Manage staff who can request or approve items.</CardDescription>
                        </div>
                        <Button onClick={() => openStaffDialog()} size="sm"><PlusCircle className="mr-2 h-4 w-4"/>Add Staff</Button>
                    </CardHeader>
                    <CardContent className="space-y-4">
                         <div className="max-h-80 overflow-y-auto pr-2">
                             <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Name</TableHead>
                                        <TableHead>Role</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {staffMembers.map((s) => (
                                        <TableRow key={s.id}>
                                            <TableCell className="font-medium">{s.name}</TableCell>
                                            <TableCell>{s.role}</TableCell>
                                            <TableCell className="text-right space-x-1">
                                                 <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openStaffDialog(s.id)}>
                                                    <Edit className="h-4 w-4" />
                                                 </Button>
                                                 <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-8 w-8">
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                         <AlertDialogHeader>
                                                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                            <AlertDialogDescription>
                                                                Deleting staff member "{s.name}" cannot be undone.
                                                            </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                            <AlertDialogAction onClick={() => handleDeleteStaffSubmit(s.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                                                Delete
                                                            </AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                 </AlertDialog>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                     {staffMembers.length === 0 && <TableRow><TableCell colSpan={3} className="text-center h-24">No staff members defined.</TableCell></TableRow>}
                                </TableBody>
                            </Table>
                         </div>
                    </CardContent>
                </Card>

                {/* Grades/Classes */}
                <Card className="lg:col-span-2">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>Grades / Classes</CardTitle>
                            <CardDescription>Manage grades or classes that can receive items.</CardDescription>
                        </div>
                         <Button onClick={() => openGradeDialog()} size="sm"><PlusCircle className="mr-2 h-4 w-4"/>Add Grade</Button>
                    </CardHeader>
                     <CardContent className="space-y-4">
                        <div className="max-h-80 overflow-y-auto pr-2">
                             <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Name</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {grades.map((g) => (
                                        <TableRow key={g.id}>
                                            <TableCell className="font-medium">{g.name}</TableCell>
                                            <TableCell className="text-right space-x-1">
                                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openGradeDialog(g.id)}>
                                                    <Edit className="h-4 w-4" />
                                                </Button>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-8 w-8">
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                            <AlertDialogDescription>
                                                                Deleting grade "{g.name}" cannot be undone.
                                                            </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                            <AlertDialogAction onClick={() => handleDeleteGradeSubmit(g.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                                                Delete
                                                            </AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                    {grades.length === 0 && <TableRow><TableCell colSpan={2} className="text-center h-24">No grades defined.</TableCell></TableRow>}
                                </TableBody>
                            </Table>
                        </div>
                    </CardContent>
                </Card>
                
                {/* Suppliers */}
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
                                     <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-8 w-8">
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                Deleting supplier "{sup}" might affect purchase order records. This action cannot be undone.
                                            </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => handleDeleteSupplierSubmit(sup)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                                Delete
                                            </AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                     </AlertDialog>
                                </div>
                            ))}
                             {suppliers.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No suppliers defined.</p>}
                        </div>
                    </CardContent>
                </Card>

            </div>

            {/* Staff Add/Edit Dialog */}
            <Dialog open={isStaffDialogOpen} onOpenChange={setIsStaffDialogOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{editingStaff ? 'Edit Staff Member' : 'Add New Staff Member'}</DialogTitle>
                        <DialogDescription>
                            {editingStaff ? `Update details for ${editingStaff.name}.` : 'Enter the details for the new staff member.'}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="staff-name" className="text-right">Name *</Label>
                            <Input id="staff-name" value={staffName} onChange={(e) => setStaffName(e.target.value)} className="col-span-3" />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="staff-role" className="text-right">Role *</Label>
                            <Input id="staff-role" value={staffRole} onChange={(e) => setStaffRole(e.target.value)} className="col-span-3" />
                        </div>
                    </div>
                    <DialogFooter>
                        <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                        <Button onClick={handleStaffDialogSubmit}>{editingStaff ? 'Save Changes' : 'Add Staff'}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Grade Add/Edit Dialog */}
             <Dialog open={isGradeDialogOpen} onOpenChange={setIsGradeDialogOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{editingGrade ? 'Edit Grade/Class' : 'Add New Grade/Class'}</DialogTitle>
                        <DialogDescription>
                             {editingGrade ? `Update details for ${editingGrade.name}.` : 'Enter the name for the new grade or class.'}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="grade-name" className="text-right">Name *</Label>
                            <Input id="grade-name" value={gradeName} onChange={(e) => setGradeName(e.target.value)} className="col-span-3" placeholder="e.g., Grade 6B" />
                        </div>
                    </div>
                    <DialogFooter>
                        <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                        <Button onClick={handleGradeDialogSubmit}>{editingGrade ? 'Save Changes' : 'Add Grade'}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
