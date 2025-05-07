
'use client';

import * as React from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { ArrowLeft, ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { useAuditLogStore } from '@/lib/store';
import type { AuditLogEntry, AuditLogActionType, AuditLogStatus } from "@/lib/types";
import { ClientOnlyDate } from '@/components/client-only-date';
import { Skeleton } from '@/components/ui/skeleton';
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

const ITEMS_PER_PAGE = 15;

const getStatusBadgeVariant = (status: AuditLogStatus) => {
    switch (status) {
        case 'success': return 'default'; // Using Shadcn's default for success-like appearance
        case 'failure': return 'destructive';
        case 'info': return 'secondary';
        case 'pending': return 'outline';
        default: return 'secondary';
    }
};

// Collect all possible action types for filtering
const allActionTypes: AuditLogActionType[] = [
  'ADD_ITEM', 'UPDATE_ITEM', 'DELETE_ITEM', 'BATCH_DELETE_ITEMS',
  'ADD_LOCATION', 'UPDATE_LOCATION', 'DELETE_LOCATION', 'BATCH_DELETE_LOCATIONS',
  'ADD_STAFF', 'UPDATE_STAFF', 'DELETE_STAFF',
  'ADD_GRADE', 'UPDATE_GRADE', 'DELETE_GRADE',
  'ADD_CATEGORY', 'UPDATE_CATEGORY', 'DELETE_CATEGORY',
  'ADD_UNIT', 'UPDATE_UNIT', 'DELETE_UNIT',
  'ADD_SUPPLIER', 'UPDATE_SUPPLIER', 'DELETE_SUPPLIER',
  'CREATE_REQUISITION', 'UPDATE_REQUISITION', 'APPROVE_REQUISITION', 'REJECT_REQUISITION', 'DELETE_REQUISITION', 'BATCH_DELETE_REQUISITIONS',
  'CREATE_ISSUANCE', 'DELETE_ISSUANCE', 'BATCH_DELETE_ISSUANCES',
  'CREATE_PO', 'UPDATE_PO', 'APPROVE_PO', 'ORDER_PO', 'RECEIVE_PO', 'CANCEL_PO', 'DELETE_PO', 'BATCH_DELETE_POS',
  'LOGIN_SUCCESS', 'LOGIN_FAILURE', 'LOGOUT',
  'SETTINGS_UPDATE',
  'UNKNOWN_ACTION',
  'API_ERROR'
];


export default function AuditLogPage() {
    const { toast } = useToast();
    const { logs, clearLogs } = useAuditLogStore();
    const [currentPage, setCurrentPage] = React.useState(1);
    const [searchTerm, setSearchTerm] = React.useState('');
    const [actionFilter, setActionFilter] = React.useState<AuditLogActionType | 'all'>('all');
    const [statusFilter, setStatusFilter] = React.useState<AuditLogStatus | 'all'>('all');
    const [isClient, setIsClient] = React.useState(false);
    const [isClearLogsDialogOpen, setIsClearLogsDialogOpen] = React.useState(false);


    React.useEffect(() => {
      setIsClient(true);
    }, []);

    const filteredLogs = React.useMemo(() => {
        return logs.filter(log => {
            const matchesSearch = searchTerm === '' ||
                log.details.toLowerCase().includes(searchTerm.toLowerCase()) ||
                log.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (log.targetId && log.targetId.toLowerCase().includes(searchTerm.toLowerCase()));

            const matchesAction = actionFilter === 'all' || log.action === actionFilter;
            const matchesStatus = statusFilter === 'all' || log.status === statusFilter;

            return matchesSearch && matchesAction && matchesStatus;
        }).sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    }, [logs, searchTerm, actionFilter, statusFilter]);

    const totalPages = Math.ceil(filteredLogs.length / ITEMS_PER_PAGE);
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    const currentLogs = filteredLogs.slice(startIndex, endIndex);

    const handlePreviousPage = () => setCurrentPage((prev) => Math.max(prev - 1, 1));
    const handleNextPage = () => setCurrentPage((prev) => Math.min(prev + 1, totalPages));
    const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(event.target.value);
        setCurrentPage(1);
    };
    const handleActionFilterChange = (value: string) => {
        setActionFilter(value as AuditLogActionType | 'all');
        setCurrentPage(1);
    };
    const handleStatusFilterChange = (value: string) => {
        setStatusFilter(value as AuditLogStatus | 'all');
        setCurrentPage(1);
    };

    const handleClearLogs = () => {
        clearLogs();
        toast({ title: "Audit Logs Cleared", description: "All audit log entries have been removed." });
        setIsClearLogsDialogOpen(false);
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
                <h1 className="text-3xl font-bold">Audit Log</h1>
            </div>

            <Card className="mb-6 md:mb-8">
                <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4">
                    <div>
                        <CardTitle>Activity History</CardTitle>
                        <CardDescription>Review system and user activities.</CardDescription>
                    </div>
                    <Button variant="destructive" size="sm" onClick={() => setIsClearLogsDialogOpen(true)} disabled={logs.length === 0}>
                        <Trash2 className="mr-2 h-4 w-4" /> Clear Logs
                    </Button>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col sm:flex-row items-center gap-4 mb-6">
                        <Input
                            placeholder="Search by Details, User, Target ID..."
                            value={searchTerm}
                            onChange={handleSearchChange}
                            className="sm:max-w-xs w-full"
                        />
                        <Select value={actionFilter} onValueChange={handleActionFilterChange}>
                            <SelectTrigger className="w-full sm:w-[220px]">
                                <SelectValue placeholder="Filter by action" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Actions</SelectItem>
                                {allActionTypes.map(type => (
                                    <SelectItem key={type} value={type}>{type.replace(/_/g, ' ')}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                         <Select value={statusFilter} onValueChange={handleStatusFilterChange}>
                            <SelectTrigger className="w-full sm:w-[180px]">
                                <SelectValue placeholder="Filter by status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Statuses</SelectItem>
                                <SelectItem value="success">Success</SelectItem>
                                <SelectItem value="failure">Failure</SelectItem>
                                <SelectItem value="info">Info</SelectItem>
                                <SelectItem value="pending">Pending</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[150px]">Timestamp</TableHead>
                                    <TableHead>Action</TableHead>
                                    <TableHead>Details</TableHead>
                                    <TableHead className="hidden md:table-cell">User</TableHead>
                                    <TableHead className="hidden lg:table-cell">Target ID</TableHead>
                                    <TableHead>Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {!isClient && currentLogs.length === 0 ? (
                                    Array(ITEMS_PER_PAGE > 10 ? 10 : ITEMS_PER_PAGE).fill(null).map((_, index) => (
                                        <TableRow key={`skeleton-log-${index}`}>
                                            <TableCell><Skeleton className="h-5 w-28 rounded" /></TableCell>
                                            <TableCell><Skeleton className="h-5 w-24 rounded" /></TableCell>
                                            <TableCell><Skeleton className="h-5 w-48 rounded" /></TableCell>
                                            <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-20 rounded" /></TableCell>
                                            <TableCell className="hidden lg:table-cell"><Skeleton className="h-5 w-24 rounded" /></TableCell>
                                            <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                                        </TableRow>
                                    ))
                                ) : currentLogs.length > 0 ? (
                                    currentLogs.map((log) => (
                                        <TableRow key={log.id}>
                                            <TableCell>
                                                <ClientOnlyDate date={log.timestamp} options={{ year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }} />
                                            </TableCell>
                                            <TableCell className="font-medium">{log.action.replace(/_/g, ' ')}</TableCell>
                                            <TableCell className="max-w-sm truncate" title={log.details}>{log.details}</TableCell>
                                            <TableCell className="hidden md:table-cell">{log.user}</TableCell>
                                            <TableCell className="hidden lg:table-cell">{log.targetId ?? '-'}</TableCell>
                                            <TableCell>
                                                <Badge variant={getStatusBadgeVariant(log.status)} className="whitespace-nowrap">
                                                    {log.status}
                                                </Badge>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={6} className="h-24 text-center">
                                            No audit logs found matching your criteria.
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
                                    <Button variant="outline" size="sm" onClick={handlePreviousPage} disabled={currentPage === 1}>
                                        <ChevronLeft className="h-4 w-4 md:mr-1" />
                                        <span className="hidden md:inline">Previous</span>
                                    </Button>
                                    <Button variant="outline" size="sm" onClick={handleNextPage} disabled={currentPage === totalPages}>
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

            <AlertDialog open={isClearLogsDialogOpen} onOpenChange={setIsClearLogsDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure you want to clear all audit logs?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. All audit log entries will be permanently deleted.
                            This might affect your ability to trace system activities.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleClearLogs} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                            Clear All Logs
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}
