
'use client';

import * as React from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MoreHorizontal, PlusCircle, Eye, Printer, FileDown, ChevronLeft, ChevronRight } from "lucide-react";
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
import { ClientOnlyDate } from '@/components/client-only-date'; // Import ClientOnlyDate
import { Skeleton } from '@/components/ui/skeleton';

const ITEMS_PER_PAGE = 10;

export default function IssuancePage() {
    const { issues } = useIssuanceStore();
    const [currentPage, setCurrentPage] = React.useState(1);
    const [searchTerm, setSearchTerm] = React.useState('');
    const [typeFilter, setTypeFilter] = React.useState<IssueType | 'all'>('all');
    const [isClient, setIsClient] = React.useState(false);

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
        }).sort((a,b) => new Date(b.dateIssued).getTime() - new Date(a.dateIssued).getTime()); // Sort by most recent
    }, [issues, searchTerm, typeFilter]);

    const totalPages = Math.ceil(filteredIssues.length / ITEMS_PER_PAGE);
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    const currentIssues = filteredIssues.slice(startIndex, endIndex);

    const handlePreviousPage = () => {
        setCurrentPage((prev) => Math.max(prev - 1, 1));
    };

    const handleNextPage = () => {
        setCurrentPage((prev) => Math.min(prev + 1, totalPages));
    };

    const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(event.target.value);
        setCurrentPage(1);
    };

     const handleTypeChange = (value: string) => {
        setTypeFilter(value as IssueType | 'all');
        setCurrentPage(1);
    };

     // TODO: Implement View/Print/Export functionality

    return (
        <>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                <h1 className="text-3xl font-bold">Inventory Issuance Log</h1>
                <Button asChild>
                    <Link href="/issuance/new">
                        <PlusCircle className="mr-2 h-4 w-4" /> New Impromptu Issue
                    </Link>
                </Button>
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

            <Card>
                <CardHeader>
                    <CardTitle>Issuance History</CardTitle>
                    <CardDescription>Record of all items issued from inventory.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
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
                                {currentIssues.length > 0 ? (
                                    currentIssues.map((issue) => (
                                        <TableRow key={issue.id}>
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
                                                        <DropdownMenuItem> {/* TODO: Implement view details */}
                                                            <Eye className="mr-2 h-4 w-4" /> View Details
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem> {/* TODO: Implement print issue slip */}
                                                            <Printer className="mr-2 h-4 w-4" /> Print Slip
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={8} className="h-24 text-center">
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
        </>
    );
}
