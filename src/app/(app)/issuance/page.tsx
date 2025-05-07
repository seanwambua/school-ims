
'use client';

import * as React from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MoreHorizontal, PlusCircle, Eye, Printer, FileDown, ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useIssuanceStore } from '@/lib/store';
import type { Issue, IssueType } from "@/lib/types";
import { ClientOnlyDate } from '@/components/client-only-date'; 
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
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
import { useToast } from '@/hooks/use-toast';


const ITEMS_PER_PAGE = 10;

export default function IssuancePage() {
    const { issues, deleteIssue, deleteMultipleIssues } = useIssuanceStore(); // Added deleteIssue, deleteMultipleIssues
    const { toast } = useToast();
    const [currentPage, setCurrentPage] = React.useState(1);
    const [searchTerm, setSearchTerm] = React.useState('');
    const [typeFilter, setTypeFilter] = React.useState<IssueType | 'all'>('all');
    const [isClient, setIsClient] = React.useState(false);

    // State for batch delete
    const [selectedIssueIds, setSelectedIssueIds] = React.useState<string[]>([]);
    const [isBatchDeleteIssueDialogOpen, setIsBatchDeleteIssueDialogOpen] = React.useState(false);


    React.useEffect(() => {
      setIsClient(true);
    }, []);

    const filteredIssues = React.useMemo(() => {
        return issues.filter(issue => {
            const matchesSearch = searchTerm === '' ||
                issue.itemName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                issue.issuedTo.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (issue.requisitionId && issue.requisitionId.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (issue.notes && issue.notes.toLowerCase().includes(searchTerm.toLowerCase()));

            const matchesType = typeFilter === 'all' || issue.type === typeFilter;

            return matchesSearch && matchesType;
        }).sort((a,b) => new Date(b.dateIssued).getTime() - new Date(a.dateIssued).getTime()); 
    }, [issues, searchTerm, typeFilter]);

    const totalPages = Math.ceil(filteredIssues.length / ITEMS_PER_PAGE);
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    const currentIssues = filteredIssues.slice(startIndex, endIndex);

    const handlePreviousPage = () => {
        setCurrentPage((prev) => Math.max(prev - 1, 1));
        setSelectedIssueIds([]);
    };

    const handleNextPage = () => {
        setCurrentPage((prev) => Math.min(prev + 1, totalPages));
        setSelectedIssueIds([]);
    };

    const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(event.target.value);
        setCurrentPage(1);
    };

     const handleTypeChange = (value: string) => {
        setTypeFilter(value as IssueType | 'all');
        setCurrentPage(1);
    };

    const executeBatchDeleteIssue = () => {
        deleteMultipleIssues(selectedIssueIds);
        toast({
        title: `${selectedIssueIds.length} Issuance Record(s) Deleted`,
        description: "Selected issuance records have been removed.",
        });
        setIsBatchDeleteIssueDialogOpen(false);
        setSelectedIssueIds([]);
    };

    const handleSelectAllIssues = (checked: boolean) => {
        if (checked) {
            setSelectedIssueIds(currentIssues.map(issue => issue.id));
        } else {
            setSelectedIssueIds([]);
        }
    };

    const handleSelectIssue = (issueId: string, checked: boolean) => {
        if (checked) {
            setSelectedIssueIds([...selectedIssueIds, issueId]);
        } else {
            setSelectedIssueIds(selectedIssueIds.filter(id => id !== issueId));
        }
    };

    const isSelectAllIssuesIndeterminate = selectedIssueIds.length > 0 && selectedIssueIds.length < currentIssues.length;
    const isSelectAllIssuesChecked = selectedIssueIds.length === currentIssues.length && currentIssues.length > 0;

    let selectAllIssuesCheckedState: boolean | 'indeterminate' = false;
    if (isSelectAllIssuesIndeterminate) {
        selectAllIssuesCheckedState = 'indeterminate';
    } else if (isSelectAllIssuesChecked) {
        selectAllIssuesCheckedState = true;
    }


    return (
        <>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                <h1 className="text-3xl font-bold">Inventory Issuance Log</h1>
                <div className="flex gap-2">
                    {selectedIssueIds.length > 0 && (
                         <Button variant="destructive" onClick={() => setIsBatchDeleteIssueDialogOpen(true)}>
                            <Trash2 className="mr-2 h-4 w-4" /> Delete ({selectedIssueIds.length})
                        </Button>
                    )}
                    <Button asChild>
                        <Link href="/issuance/new">
                            <PlusCircle className="mr-2 h-4 w-4" /> New Impromptu Issue
                        </Link>
                    </Button>
                </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4 mb-6">
                <Input
                    placeholder="Search by Item, Issued To, Notes..."
                    value={searchTerm}
                    onChange={handleSearchChange}
                    className="max-w-sm"
                />
                 <Select value={typeFilter} onValueChange={handleTypeChange}>
                    <SelectTrigger className="w-full sm:w-[180px]">
                        <SelectValue placeholder="Filter by type" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Types</SelectItem>
                        <SelectItem value="Requisition">Requisition</SelectItem>
                        <SelectItem value="Impromptu">Impromptu</SelectItem>
                    </SelectContent>
                </Select>
                 <Button variant="outline" className="w-full sm:w-auto">
                    <FileDown className="mr-2 h-4 w-4" /> Export Log
                 </Button>
            </div>

            <Card className="mb-6 md:mb-8"> {/* Added bottom margin */}
                <CardHeader>
                    <CardTitle>Issuance History</CardTitle>
                    <CardDescription>Record of all items issued from inventory.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead padding="checkbox" className="w-[40px]">
                                        <Checkbox
                                            checked={selectAllIssuesCheckedState}
                                            onCheckedChange={(checked) => handleSelectAllIssues(Boolean(checked))}
                                            aria-label="Select all issuance records on this page"
                                        />
                                    </TableHead>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Item Name</TableHead>
                                    <TableHead className="text-right">Qty</TableHead>
                                    <TableHead>Issued To</TableHead>
                                    <TableHead>Type</TableHead>
                                    <TableHead className="hidden md:table-cell">Req No.</TableHead>
                                    <TableHead className="hidden lg:table-cell">Notes</TableHead>
                                    <TableHead className="text-right"><span className="sr-only">Actions</span></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {!isClient && currentIssues.length === 0 ? (
                                    Array(5).fill(null).map((_, index) => (
                                        <TableRow key={`skeleton-issue-${index}`}>
                                            <TableCell><Skeleton className="h-5 w-5 rounded" /></TableCell>
                                            <TableCell><Skeleton className="h-5 w-24 rounded" /></TableCell>
                                            <TableCell><Skeleton className="h-5 w-32 rounded" /></TableCell>
                                            <TableCell className="text-right"><Skeleton className="h-5 w-10 rounded ml-auto" /></TableCell>
                                            <TableCell><Skeleton className="h-5 w-28 rounded" /></TableCell>
                                            <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                                            <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-16 rounded" /></TableCell>
                                            <TableCell className="hidden lg:table-cell"><Skeleton className="h-5 w-36 rounded" /></TableCell>
                                            <TableCell className="text-right"><Skeleton className="h-8 w-8 rounded" /></TableCell>
                                        </TableRow>
                                    ))
                                ) : currentIssues.length > 0 ? (
                                    currentIssues.map((issue) => (
                                        <TableRow key={issue.id} data-state={selectedIssueIds.includes(issue.id) ? "selected" : ""}>
                                            <TableCell padding="checkbox">
                                                <Checkbox
                                                    checked={selectedIssueIds.includes(issue.id)}
                                                    onCheckedChange={(checked) => handleSelectIssue(issue.id, Boolean(checked))}
                                                    aria-label={`Select issuance record for ${issue.itemName}`}
                                                />
                                            </TableCell>
                                            <TableCell><ClientOnlyDate date={issue.dateIssued} /></TableCell>
                                            <TableCell className="font-medium">{issue.itemName}</TableCell>
                                            <TableCell className="text-right">{issue.quantityIssued}</TableCell>
                                            <TableCell>{issue.issuedTo.name} ({issue.issuedTo.type})</TableCell>
                                            <TableCell>
                                                <Badge variant={issue.type === 'Requisition' ? 'secondary' : 'outline'} className="whitespace-nowrap">
                                                    {issue.type}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="hidden md:table-cell">{issue.requisitionId ?? 'N/A'}</TableCell>
                                            <TableCell className="hidden lg:table-cell truncate max-w-xs">{issue.notes ?? '-'}</TableCell>
                                            <TableCell className="text-right">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button aria-haspopup="true" size="icon" variant="ghost">
                                                            <MoreHorizontal className="h-4 w-4" />
                                                            <span className="sr-only">Toggle menu</span>
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                        <DropdownMenuItem> 
                                                            <Eye className="mr-2 h-4 w-4" /> View Details
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem> 
                                                            <Printer className="mr-2 h-4 w-4" /> Print Slip
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem
                                                            onSelect={() => {
                                                                // Single delete confirmation can be added here if needed,
                                                                // or rely on batch delete. For simplicity, this example
                                                                // could trigger batch delete for a single item.
                                                                setSelectedIssueIds([issue.id]);
                                                                setIsBatchDeleteIssueDialogOpen(true);
                                                            }}
                                                            className="text-destructive focus:text-destructive focus:bg-destructive/10"
                                                            >
                                                            <Trash2 className="mr-2 h-4 w-4" /> Delete Record
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={9} className="h-24 text-center">
                                            No issuance records found matching your criteria.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>

                    {isClient ? (
                        totalPages > 1 && (
                            <div className="flex flex-col sm:flex-row items-center justify-between space-y-2 sm:space-y-0 pt-4">
                                <span className="text-sm text-muted-foreground mb-2 sm:mb-0">
                                    Page {currentPage} of {totalPages}
                                </span>
                                <div className="flex space-x-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={handlePreviousPage}
                                        disabled={currentPage === 1}
                                    >
                                        <ChevronLeft className="h-4 w-4 md:mr-1" />
                                        <span className="hidden md:inline">Previous</span>
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={handleNextPage}
                                        disabled={currentPage === totalPages}
                                    >
                                        <span className="hidden md:inline">Next</span>
                                        <ChevronRight className="h-4 w-4 md:ml-1" />
                                    </Button>
                                </div>
                            </div>
                        )
                    ) : (
                       <div className="pt-4 flex flex-col sm:flex-row items-center justify-between space-y-2 sm:space-y-0 min-h-[52px]">
                           <Skeleton className="h-5 w-20 rounded-md" />
                           <div className="flex space-x-2">
                               <Skeleton className="h-9 w-[90px] rounded-md" />
                               <Skeleton className="h-9 w-[70px] rounded-md" />
                           </div>
                       </div>
                    )}
                </CardContent>
            </Card>

            <AlertDialog open={isBatchDeleteIssueDialogOpen} onOpenChange={setIsBatchDeleteIssueDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                    <AlertDialogTitle>Delete Selected Issuance Records?</AlertDialogTitle>
                    <AlertDialogDescription>
                        Are you sure you want to delete {selectedIssueIds.length} issuance record(s)? This action cannot be undone.
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={executeBatchDeleteIssue} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                        Delete Records
                    </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

