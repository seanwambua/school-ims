
'use client';

import * as React from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PlusCircle, Trash2, Save, Edit } from "lucide-react"; // Import necessary icons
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
import { useToast } from "@/hooks/use-toast"; // For user feedback

// Mock Data (Replace with actual data fetching and state management)
const initialCategories = ["Stationery", "Cleaning Supplies", "IT Equipment", "Textbooks", "Furniture", "Sports Gear"];
const initialLocations = [
    { id: "loc-001", name: "Main Store - Shelf A1", description: "Top shelf for exercise books" },
    { id: "loc-002", name: "Main Store - Shelf A2", description: "Pens and pencils" },
    { id: "loc-003", name: "Staff Room Cabinet", description: "Markers and teaching aids" },
];
const initialStaff = [
    { id: "staff-1", name: "Alice Johnson", role: "Teacher" },
    { id: "staff-2", name: "Bob Williams", role: "Admin Secretary" },
    { id: "staff-3", name: "Charlie Brown", role: "Head Teacher" },
];
const initialGrades = [
    { id: "grade-1", name: "Grade 1A" },
    { id: "grade-5B", name: "Grade 5B" },
    { id: "grade-7", name: "Grade 7" },
];


export default function SettingsPage() {
    const { toast } = useToast();

    // State for each section (simple state for demonstration)
    const [categories, setCategories] = React.useState<string[]>(initialCategories);
    const [newCategory, setNewCategory] = React.useState<string>('');

    const [locations, setLocations] = React.useState(initialLocations);
    const [newLocationName, setNewLocationName] = React.useState<string>('');
    const [newLocationDesc, setNewLocationDesc] = React.useState<string>('');

    const [staff, setStaff] = React.useState(initialStaff);
    const [newStaffName, setNewStaffName] = React.useState<string>('');
    const [newStaffRole, setNewStaffRole] = React.useState<string>('');

    const [grades, setGrades] = React.useState(initialGrades);
    const [newGradeName, setNewGradeName] = React.useState<string>('');


    // --- Handlers --- (Replace with actual API calls/mutations)

    // Category Handlers
    const handleAddCategory = () => {
        if (newCategory.trim() && !categories.includes(newCategory.trim())) {
            setCategories([...categories, newCategory.trim()]);
            setNewCategory('');
            toast({ title: "Category Added", description: `"${newCategory.trim()}" added.` });
        } else {
             toast({ title: "Invalid Category", description: "Category name cannot be empty or duplicate.", variant: "destructive" });
        }
    };
    const handleDeleteCategory = (categoryToDelete: string) => {
        setCategories(categories.filter(cat => cat !== categoryToDelete));
         toast({ title: "Category Deleted", description: `"${categoryToDelete}" removed.` });
    };

    // Location Handlers
    const handleAddLocation = () => {
        if (newLocationName.trim()) {
             const newLoc = { id: `loc-${Date.now()}`, name: newLocationName.trim(), description: newLocationDesc.trim() };
             setLocations([...locations, newLoc]);
             setNewLocationName('');
             setNewLocationDesc('');
             toast({ title: "Location Added", description: `"${newLoc.name}" added.` });
        } else {
            toast({ title: "Invalid Location", description: "Location name cannot be empty.", variant: "destructive" });
        }
    };
    const handleDeleteLocation = (locationId: string) => {
        const locToDelete = locations.find(loc => loc.id === locationId);
        setLocations(locations.filter(loc => loc.id !== locationId));
         toast({ title: "Location Deleted", description: `"${locToDelete?.name}" removed.` });
    };
    // TODO: Add Edit Location functionality

     // Staff Handlers
     const handleAddStaff = () => {
        if (newStaffName.trim() && newStaffRole.trim()) {
             const newSt = { id: `staff-${Date.now()}`, name: newStaffName.trim(), role: newStaffRole.trim() };
             setStaff([...staff, newSt]);
             setNewStaffName('');
             setNewStaffRole('');
             toast({ title: "Staff Added", description: `"${newSt.name}" added.` });
        } else {
             toast({ title: "Invalid Staff", description: "Staff name and role cannot be empty.", variant: "destructive" });
        }
    };
    const handleDeleteStaff = (staffId: string) => {
        const staffToDelete = staff.find(s => s.id === staffId);
        setStaff(staff.filter(s => s.id !== staffId));
         toast({ title: "Staff Deleted", description: `"${staffToDelete?.name}" removed.` });
    };
    // TODO: Add Edit Staff functionality

     // Grade Handlers
     const handleAddGrade = () => {
        if (newGradeName.trim()) {
             const newGr = { id: `grade-${Date.now()}`, name: newGradeName.trim() };
             setGrades([...grades, newGr]);
             setNewGradeName('');
             toast({ title: "Grade Added", description: `"${newGr.name}" added.` });
        } else {
             toast({ title: "Invalid Grade", description: "Grade name cannot be empty.", variant: "destructive" });
        }
    };
     const handleDeleteGrade = (gradeId: string) => {
        const gradeToDelete = grades.find(g => g.id === gradeId);
        setGrades(grades.filter(g => g.id !== gradeId));
        toast({ title: "Grade Deleted", description: `"${gradeToDelete?.name}" removed.` });
    };
    // TODO: Add Edit Grade functionality


    return (
        <>
            <h1 className="text-3xl font-bold mb-6">Settings</h1>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Item Categories */}
                <Card>
                    <CardHeader>
                        <CardTitle>Item Categories</CardTitle>
                        <CardDescription>Manage categories used for inventory items.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex gap-2">
                            <Input
                                placeholder="New category name"
                                value={newCategory}
                                onChange={(e) => setNewCategory(e.target.value)}
                            />
                            <Button onClick={handleAddCategory} size="icon" aria-label="Add Category">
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
                                                This action cannot be undone. Deleting category "{cat}" might affect existing items.
                                            </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => handleDeleteCategory(cat)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                                Delete
                                            </AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                     </AlertDialog>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                {/* Storage Locations */}
                <Card>
                    <CardHeader>
                        <CardTitle>Storage Locations</CardTitle>
                        <CardDescription>Manage locations where items are stored.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex flex-col sm:flex-row gap-2">
                            <Input
                                placeholder="New location name"
                                value={newLocationName}
                                onChange={(e) => setNewLocationName(e.target.value)}
                                className="flex-grow"
                            />
                             <Input
                                placeholder="Description (optional)"
                                value={newLocationDesc}
                                onChange={(e) => setNewLocationDesc(e.target.value)}
                                className="flex-grow"
                            />
                            <Button onClick={handleAddLocation} size="icon" aria-label="Add Location" className="mt-2 sm:mt-0">
                                <PlusCircle className="h-4 w-4" />
                            </Button>
                        </div>
                         <div className="max-h-60 overflow-y-auto pr-2">
                             <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Name</TableHead>
                                        <TableHead>Description</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {locations.map((loc) => (
                                        <TableRow key={loc.id}>
                                            <TableCell className="font-medium">{loc.name}</TableCell>
                                            <TableCell>{loc.description || '-'}</TableCell>
                                            <TableCell className="text-right space-x-1">
                                                 <Button variant="ghost" size="icon" className="h-8 w-8"> {/* // TODO: Add Edit Functionality */}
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
                                                            Deleting location "{loc.name}" might affect item records.
                                                        </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => handleDeleteLocation(loc.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                                            Delete
                                                        </AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                 </AlertDialog>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                         </div>
                    </CardContent>
                </Card>

                 {/* Staff Members */}
                <Card>
                    <CardHeader>
                        <CardTitle>Staff Members</CardTitle>
                        <CardDescription>Manage staff who can request or approve items.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                         <div className="flex flex-col sm:flex-row gap-2">
                            <Input
                                placeholder="Staff name"
                                value={newStaffName}
                                onChange={(e) => setNewStaffName(e.target.value)}
                                className="flex-grow"
                            />
                             <Input
                                placeholder="Role (e.g., Teacher)"
                                value={newStaffRole}
                                onChange={(e) => setNewStaffRole(e.target.value)}
                                className="flex-grow"
                            />
                            <Button onClick={handleAddStaff} size="icon" aria-label="Add Staff" className="mt-2 sm:mt-0">
                                <PlusCircle className="h-4 w-4" />
                            </Button>
                        </div>
                         <div className="max-h-60 overflow-y-auto pr-2">
                             <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Name</TableHead>
                                        <TableHead>Role</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {staff.map((s) => (
                                        <TableRow key={s.id}>
                                            <TableCell className="font-medium">{s.name}</TableCell>
                                            <TableCell>{s.role}</TableCell>
                                            <TableCell className="text-right space-x-1">
                                                 <Button variant="ghost" size="icon" className="h-8 w-8"> {/* // TODO: Add Edit Functionality */}
                                                    <Edit className="h-4 w-4" />
                                                 </Button>
                                                 <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-8 w-8">
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        {/* ... Delete confirmation ... */}
                                                         <AlertDialogHeader>
                                                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                            <AlertDialogDescription>
                                                                Deleting staff member "{s.name}" cannot be undone.
                                                            </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                            <AlertDialogAction onClick={() => handleDeleteStaff(s.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                                                Delete
                                                            </AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                 </AlertDialog>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                         </div>
                    </CardContent>
                </Card>

                 {/* Grades/Classes */}
                <Card>
                    <CardHeader>
                        <CardTitle>Grades / Classes</CardTitle>
                        <CardDescription>Manage grades or classes that can receive items.</CardDescription>
                    </CardHeader>
                     <CardContent className="space-y-4">
                        <div className="flex gap-2">
                            <Input
                                placeholder="New grade/class name (e.g., Grade 4A)"
                                value={newGradeName}
                                onChange={(e) => setNewGradeName(e.target.value)}
                            />
                            <Button onClick={handleAddGrade} size="icon" aria-label="Add Grade">
                                <PlusCircle className="h-4 w-4" />
                            </Button>
                        </div>
                        <div className="max-h-60 overflow-y-auto pr-2 space-y-2">
                            {grades.map((g) => (
                                <div key={g.id} className="flex items-center justify-between p-2 border rounded-md bg-muted/50">
                                    <span>{g.name}</span>
                                     <div className="space-x-1">
                                         <Button variant="ghost" size="icon" className="h-8 w-8"> {/* // TODO: Add Edit Functionality */}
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
                                                    <AlertDialogAction onClick={() => handleDeleteGrade(g.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                                        Delete
                                                    </AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                         </AlertDialog>
                                     </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                {/* Add more settings cards as needed (e.g., Suppliers, Notifications, User Roles) */}

            </div>
        </>
    );
}
