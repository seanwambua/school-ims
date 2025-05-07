
'use client';

import * as React from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PlusCircle, Trash2, Edit, ArrowLeft } from "lucide-react";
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
import type { StaffMember } from '@/lib/types';

export default function StaffSettingsPage() {
    const { toast } = useToast();
    const {
        staffMembers, addStaffMember, updateStaffMember, deleteStaffMember, getStaffMemberById,
    } = useSettingsStore();

    const [isStaffDialogOpen, setIsStaffDialogOpen] = React.useState(false);
    const [editingStaff, setEditingStaff] = React.useState<StaffMember | undefined>(undefined);
    const [staffName, setStaffName] = React.useState('');
    const [staffRole, setStaffRole] = React.useState('');
    const [staffToDelete, setStaffToDelete] = React.useState<StaffMember | null>(null);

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
     const handleDeleteStaffConfirmation = (staff: StaffMember) => {
        setStaffToDelete(staff);
    };
    const executeDeleteStaff = () => {
        if (staffToDelete) {
            deleteStaffMember(staffToDelete.id);
            toast({ title: "Staff Member Deleted", description: `"${staffToDelete.name}" removed.`, variant: "destructive" });
            setStaffToDelete(null);
        }
    };

    return (
        <>
            <div className="flex items-center gap-4 mb-6">
                 <Button variant="outline" size="icon" className="h-7 w-7" asChild>
                    <Link href="/settings">
                        <ArrowLeft className="h-4 w-4" />
                        <span className="sr-only">Back to Settings</span>
                    </Link>
                </Button>
                <h1 className="text-3xl font-bold">Manage Staff Members</h1>
            </div>

            <Card>
                <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4">
                    <div>
                        <CardTitle>Staff List</CardTitle>
                        <CardDescription>Add, edit, or remove staff members.</CardDescription>
                    </div>
                    <Button onClick={() => openStaffDialog()} size="sm"><PlusCircle className="mr-2 h-4 w-4"/>Add Staff Member</Button>
                </CardHeader>
                <CardContent>
                     <div className="max-h-[60vh] overflow-y-auto">
                         <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Name</TableHead>
                                    <TableHead>Role</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {staffMembers.length > 0 ? (
                                    staffMembers.map((s) => (
                                        <TableRow key={s.id}>
                                            <TableCell className="font-medium">{s.name}</TableCell>
                                            <TableCell>{s.role}</TableCell>
                                            <TableCell className="text-right space-x-1">
                                                 <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openStaffDialog(s.id)} aria-label={`Edit ${s.name}`}>
                                                    <Edit className="h-4 w-4" />
                                                 </Button>
                                                 <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-8 w-8" onClick={() => handleDeleteStaffConfirmation(s)} aria-label={`Delete ${s.name}`}>
                                                      <Trash2 className="h-4 w-4" />
                                                 </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                     <TableRow><TableCell colSpan={3} className="text-center h-24">No staff members defined. Add one to get started.</TableCell></TableRow>
                                )}
                            </TableBody>
                        </Table>
                     </div>
                </CardContent>
            </Card>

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
                            <Input id="staff-name" value={staffName} onChange={(e) => setStaffName(e.target.value)} className="col-span-3" placeholder="e.g., John Doe" />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="staff-role" className="text-right">Role *</Label>
                            <Input id="staff-role" value={staffRole} onChange={(e) => setStaffRole(e.target.value)} className="col-span-3" placeholder="e.g., Teacher, Administrator" />
                        </div>
                    </div>
                    <DialogFooter>
                        <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                        <Button onClick={handleStaffDialogSubmit}>{editingStaff ? 'Save Changes' : 'Add Staff'}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {staffToDelete && (
                <AlertDialog open={!!staffToDelete} onOpenChange={(open) => { if (!open) setStaffToDelete(null); }}>
                    <AlertDialogContent>
                            <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Deleting staff member "{staffToDelete.name}" cannot be undone. This may affect historical records.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel onClick={() => setStaffToDelete(null)}>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={executeDeleteStaff} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                Delete
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
        </>
    );
}
