
'use client';

import * as React from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, FileDown, Eye, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { AuditLogEntry, AuditLogActionType, AuditLogStatus } from '@/lib/types';
import { ClientOnlyDate } from '@/components/client-only-date';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogClose,
  DialogFooter,
} from "@/components/ui/dialog";
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { motion as fm } from "framer-motion";
import { useAuditLogStore } from '@/lib/store/audit-log-store'; 
// Removed unused DropdownMenuSeparator import as it's not used
// import { DropdownMenuSeparator } from "@/components/ui/dropdown-menu"; 

const LOGS_PER_PAGE = 15;

const pageVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: "easeOut",
    },
  },
};

export default function AuditLogPage() {
  const { toast } = useToast();
  const { logs: allLogsFromStore, totalLogCount, isLoading: storeIsLoading, error, fetchLogs, clearLogs } = useAuditLogStore();
  
  const [isClient, setIsClient] = React.useState(false);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [actionFilter, setActionFilter] = React.useState<AuditLogActionType | 'all'>('all');
  const [statusFilter, setStatusFilter] = React.useState<AuditLogStatus | 'all'>('all');
  const [userFilter, setUserFilter] = React.useState('');

  const [viewingLog, setViewingLog] = React.useState<AuditLogEntry | null>(null);
  const [isViewLogDialogOpen, setIsViewLogDialogOpen] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(true); // Local loading state

  const loadLogs = React.useCallback(async () => {
    setIsLoading(true);
    const filters: any = {};
    if (actionFilter !== 'all') filters.action = actionFilter;
    if (statusFilter !== 'all') filters.status = statusFilter;
    if (userFilter) filters.user = userFilter;
    if (searchTerm) filters.searchTerm = searchTerm;

    // In a real app, fetchLogs would be async and update storeIsLoading
    // For now, we simulate it and use local isLoading
    // Simulating a fetch from the store
    setTimeout(() => {
      setIsLoading(false);
    }, 500); // Simulate fetch delay
  }, [actionFilter, statusFilter, userFilter, searchTerm]);

  React.useEffect(() => {
    setIsClient(true);
    loadLogs();
  }, [loadLogs]); 

  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, actionFilter, statusFilter, userFilter]);

  const filteredLogs = React.useMemo(() => {
    if (!isClient) return [];
    return allLogsFromStore.filter(log => {
        const matchesSearch = searchTerm === '' || 
            log.details.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (log.targetId && log.targetId.toLowerCase().includes(searchTerm.toLowerCase()));
        const matchesAction = actionFilter === 'all' || log.action === actionFilter;
        const matchesStatus = statusFilter === 'all' || log.status === statusFilter;
        const matchesUser = userFilter === '' || log.user.toLowerCase().includes(userFilter.toLowerCase());
        return matchesSearch && matchesAction && matchesStatus && matchesUser;
    });
  }, [isClient, allLogsFromStore, searchTerm, actionFilter, statusFilter, userFilter]);


  const uniqueUsers = React.useMemo(() => {
    if (!isClient || !allLogsFromStore) return [];
    const users = new Set(allLogsFromStore.map(log => log.user));
    return Array.from(users);
  }, [isClient, allLogsFromStore]);

  const uniqueActions = React.useMemo(() => {
    if (!isClient || !allLogsFromStore) return [];
    const actions = new Set(allLogsFromStore.map(log => log.action));
    return Array.from(actions).sort();
  }, [isClient, allLogsFromStore]);
  
  const currentLogsToDisplay = React.useMemo(() => {
    const startIndex = (currentPage - 1) * LOGS_PER_PAGE;
    return filteredLogs.slice(startIndex, startIndex + LOGS_PER_PAGE);
  }, [currentPage, filteredLogs]);

  const totalPages = Math.ceil(filteredLogs.length / LOGS_PER_PAGE);


  const handlePreviousPage = () => setCurrentPage((prev) => Math.max(prev - 1, 1));
  const handleNextPage = () => setCurrentPage((prev) => Math.min(prev + 1, totalPages));

  const handleExportLogs = () => {
    toast({
      title: "Export Logs",
      description: "Log export functionality is not yet implemented.",
    });
  };

  const handleOpenViewLogDialog = (log: AuditLogEntry) => {
    setViewingLog(log);
    setIsViewLogDialogOpen(true);
  };

  const getStatusBadgeVariant = (status: AuditLogStatus) => {
    switch (status) {
      case 'success': return 'success';
      case 'failure': return 'destructive';
      case 'pending': return 'secondary';
      case 'info':
      default: return 'outline';
    }
  };

  return (
    <fm.div 
      className="flex flex-col gap-6 md:gap-8 w-full"
      variants={pageVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-bold">Audit Log Trail</h1>
        <div className="flex gap-2">
          <Button onClick={loadLogs} variant="outline" className="w-full sm:w-auto" disabled={isLoading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} /> Refresh Logs
          </Button>
          <Button onClick={handleExportLogs} variant="outline" className="w-full sm:w-auto">
            <FileDown className="mr-2 h-4 w-4" /> Export Logs
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Log Entries</CardTitle>
          <CardDescription>Detailed record of all system activities and changes.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Input
              placeholder="Search details, target ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full"
              disabled={isLoading}
            />
            <Select value={actionFilter} onValueChange={(value) => setActionFilter(value as AuditLogActionType | 'all')} disabled={isLoading}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Filter by action" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Actions</SelectItem>
                {uniqueActions.map(action => <SelectItem key={action} value={action}>{action}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as AuditLogStatus | 'all')} disabled={isLoading}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Filter by status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="success">Success</SelectItem>
                <SelectItem value="failure">Failure</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="info">Info</SelectItem>
              </SelectContent>
            </Select>
            <Input
              placeholder="Filter by user..."
              value={userFilter}
              onChange={(e) => setUserFilter(e.target.value)}
              className="w-full"
              disabled={isLoading}
            />
          </div>
          {error && <p className="text-destructive text-center mb-4">Error fetching logs: {error}</p>}
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[50px]">No.</TableHead>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead className="hidden md:table-cell">Details</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right"><span className="sr-only">View</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && isClient ? (
                  Array(LOGS_PER_PAGE).fill(null).map((_, index) => (
                    <TableRow key={`skel-log-${index}`}><TableCell><Skeleton className="h-5 w-10 rounded" /></TableCell><TableCell><Skeleton className="h-5 w-36 rounded" /></TableCell><TableCell><Skeleton className="h-5 w-24 rounded" /></TableCell><TableCell><Skeleton className="h-5 w-28 rounded" /></TableCell><TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-48 rounded" /></TableCell><TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell><TableCell className="text-right"><Skeleton className="h-8 w-8 rounded" /></TableCell></TableRow>
                  ))
                ) : !isLoading && isClient && currentLogsToDisplay.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="h-24 text-center">No audit logs found matching your criteria.</TableCell></TableRow>
                ) : isClient ? (
                  currentLogsToDisplay.map((log, index) => (
                    <TableRow key={log.id}><TableCell>{(currentPage - 1) * LOGS_PER_PAGE + index + 1}</TableCell><TableCell><ClientOnlyDate date={log.timestamp} options={{ year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }} /></TableCell><TableCell>{log.user}</TableCell><TableCell><Badge variant="secondary" className="whitespace-nowrap">{log.action}</Badge></TableCell><TableCell className="hidden md:table-cell truncate max-w-sm">{log.details}</TableCell><TableCell><Badge variant={getStatusBadgeVariant(log.status)}>{log.status}</Badge></TableCell><TableCell className="text-right"><Button variant="ghost" size="icon" onClick={() => handleOpenViewLogDialog(log)}><Eye className="h-4 w-4" /><span className="sr-only">View Log Details</span></Button></TableCell></TableRow>
                  ))
                ) : ( // SSR or pre-hydration, show skeletons
                   Array(LOGS_PER_PAGE).fill(null).map((_, index) => (
                    <TableRow key={`ssr-skel-log-${index}`}><TableCell><Skeleton className="h-5 w-10 rounded" /></TableCell><TableCell><Skeleton className="h-5 w-36 rounded" /></TableCell><TableCell><Skeleton className="h-5 w-24 rounded" /></TableCell><TableCell><Skeleton className="h-5 w-28 rounded" /></TableCell><TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-48 rounded" /></TableCell><TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell><TableCell className="text-right"><Skeleton className="h-8 w-8 rounded" /></TableCell></TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          {isClient && totalPages > 1 && !isLoading && (
            <div className="flex flex-col sm:flex-row items-center justify-between space-y-2 sm:space-y-0 pt-4">
              <span className="text-sm text-muted-foreground mb-2 sm:mb-0">
                Page {currentPage} of {totalPages} (Total: {filteredLogs.length} logs)
              </span>
              <div className="flex space-x-2">
                <Button variant="outline" size="sm" onClick={handlePreviousPage} disabled={currentPage === 1 || isLoading}>
                  <ChevronLeft className="h-4 w-4 md:mr-1" /><span className="hidden md:inline">Previous</span>
                </Button>
                <Button variant="outline" size="sm" onClick={handleNextPage} disabled={currentPage === totalPages || isLoading}>
                  <span className="hidden md:inline">Next</span><ChevronRight className="h-4 w-4 md:ml-1" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isViewLogDialogOpen} onOpenChange={setIsViewLogDialogOpen}>
        <DialogContent className="sm:max-w-xl md:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Audit Log Details</DialogTitle>
            <DialogDescription>
              Full details for log entry ID: {viewingLog?.id}
            </DialogDescription>
          </DialogHeader>
          {viewingLog ? (
            <ScrollArea className="max-h-[60vh] p-1">
                <div className="space-y-3 text-sm py-4 pr-3">
                    <p><strong className="font-semibold">Timestamp:</strong> <ClientOnlyDate date={viewingLog.timestamp} options={{ dateStyle: 'medium', timeStyle: 'medium' }} /></p>
                    <p><strong className="font-semibold">User:</strong> {viewingLog.user}</p>
                    <div className="flex items-center"><strong className="font-semibold mr-1">Action:</strong> <Badge variant="secondary">{viewingLog.action}</Badge></div>
                    <div className="flex items-center"><strong className="font-semibold mr-1">Status:</strong> <Badge variant={getStatusBadgeVariant(viewingLog.status)}>{viewingLog.status}</Badge></div>
                    <p><strong className="font-semibold">Details:</strong> {viewingLog.details}</p>
                    {viewingLog.targetId && <p><strong className="font-semibold">Target ID:</strong> {viewingLog.targetId}</p>}
                    {viewingLog.previousState && (
                        <div>
                        <strong className="font-semibold">Previous State:</strong>
                        <pre className="mt-1 p-2 bg-muted/50 rounded-md text-xs overflow-x-auto">
                            {JSON.stringify(viewingLog.previousState, null, 2)}
                        </pre>
                        </div>
                    )}
                    {viewingLog.newState && (
                        <div>
                        <strong className="font-semibold">New State:</strong>
                        <pre className="mt-1 p-2 bg-muted/50 rounded-md text-xs overflow-x-auto">
                            {JSON.stringify(viewingLog.newState, null, 2)}
                        </pre>
                        </div>
                    )}
                </div>
            </ScrollArea>
          ) : <p className="text-muted-foreground py-4">Loading details...</p>}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button">Close</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </fm.div>
  );
}
