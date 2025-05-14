
'use client';

import * as React from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileDown, Calendar as CalendarIcon, BarChart2, Package, Truck, ShoppingCart, FileText, FileEdit } from "lucide-react"; 
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format, addDays, isValid, parseISO } from "date-fns"; 
import type { DateRange } from "react-day-picker";
import { cn } from "@/lib/utils";
import { Skeleton } from '@/components/ui/skeleton'; 
// import { logAuditEvent, useCurrentUserIdentity } from '@/lib/audit-logger'; // Audit logging disabled
import { useSettingsStore } from '@/lib/store';
import { motion as fm } from "framer-motion"; // Aliased import


const reportTypes = [
  { value: "stock_level", label: "Current Stock Levels", icon: Package },
  { value: "low_stock", label: "Low Stock Report", icon: Package },
  { value: "fulfillment_summary", label: "Fulfillment Summary", icon: Truck },
  { value: "requisition_status", label: "Requisition Status Overview", icon: FileText },
  { value: "po_status", label: "Purchase Order Status", icon: ShoppingCart },
  { value: "inventory_movement", label: "Inventory Movement History", icon: BarChart2 },
];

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

export default function ReportsPage() {
    const [selectedReport, setSelectedReport] = React.useState<string>('');
    const [dateRange, setDateRange] = React.useState<DateRange | undefined>(() => {
      const from = addDays(new Date(), -30);
      const to = new Date();
      return { from, to };
    });
    const [categoryFilter, setCategoryFilter] = React.useState<string>('all');
    const [statusFilter, setStatusFilter] = React.useState<string>('all'); 
    const [isGenerating, setIsGenerating] = React.useState<boolean>(false);
    const [isClient, setIsClient] = React.useState(false);
    const { categories } = useSettingsStore();
    // const currentUser = useCurrentUserIdentity(); // Audit logging disabled

    React.useEffect(() => {
        setIsClient(true);
        // logAuditEvent({action: 'VIEW_REPORTS_PAGE', details: 'User viewed reports page.', userContext: currentUser}); // Audit logging disabled
    }, []); // Audit logging disabled

    const reqStatuses = ["Pending", "Approved", "Issued", "Rejected", "All"];
    const poStatuses = ["Draft", "Pending Approval", "Approved", "Ordered", "Received", "Cancelled", "All"];

    const handleGenerateReport = () => {
        if (!selectedReport) {
            console.error("Please select a report type.");
            return;
        }
        console.log("Generating Report:", {
            type: selectedReport,
            dateRange,
            category: categoryFilter,
            status: statusFilter,
        });
        // logAuditEvent({action: 'GENERATE_REPORT', details: `User generated report: ${selectedReport}`, status: 'info', userContext: currentUser, newState: {type: selectedReport, dateRange, categoryFilter, statusFilter}}); // Audit logging disabled
        setIsGenerating(true);
        setTimeout(() => {
            setIsGenerating(false);
            console.log("Report generated (simulated).");
        }, 1500);
    };

    const showDateFilter = ["fulfillment_summary", "inventory_movement"].includes(selectedReport);
    const showCategoryFilter = ["stock_level", "low_stock", "inventory_movement"].includes(selectedReport);
    const showReqStatusFilter = ["requisition_status"].includes(selectedReport);
    const showPOStatusFilter = ["po_status"].includes(selectedReport);

    const formatDateForDisplay = (dateInput: Date | string | undefined): string => {
      if (!dateInput) return "";
      const dateObj = typeof dateInput === 'string' ? parseISO(dateInput) : dateInput;
      try {
        return isValid(dateObj) ? format(dateObj, "LLL dd, y") : "";
      } catch (e) {
        console.warn("Error formatting date:", dateInput, e);
        return "Invalid Date";
      }
    }


    return (
        <fm.div 
          className="flex flex-col gap-6 md:gap-8 w-full"
          variants={pageVariants}
          initial="hidden"
          animate="visible"
        >
            <h1 className="text-2xl sm:text-3xl font-bold">Analysis & Reports</h1>

            <Card> 
                <CardHeader>
                    <CardTitle>Generate Report</CardTitle>
                    <CardDescription>Select report type and filters to generate insights.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-2">
                        <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                            Report Type *
                        </label>
                        <Select value={selectedReport} onValueChange={setSelectedReport}>
                            <SelectTrigger className="w-full md:w-[300px]">
                                <SelectValue placeholder="Select a report to generate" />
                            </SelectTrigger>
                            <SelectContent>
                                {reportTypes.map((report) => (
                                    <SelectItem key={report.value} value={report.value}>
                                        <div className="flex items-center gap-2">
                                            <report.icon className="h-4 w-4 text-muted-foreground" />
                                            {report.label}
                                        </div>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                         {!selectedReport && <p className="text-sm text-destructive">Please select a report type.</p>}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                         {showDateFilter && isClient && ( 
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Date Range</label>
                                <Popover>
                                    <PopoverTrigger asChild>
                                    <Button
                                        id="date"
                                        variant={"outline"}
                                        className={cn(
                                        "w-full justify-start text-left font-normal",
                                        !dateRange && "text-muted-foreground"
                                        )}
                                    >
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {dateRange?.from ? (
                                        dateRange.to ? (
                                            <>
                                            {formatDateForDisplay(dateRange.from)} -{" "}
                                            {formatDateForDisplay(dateRange.to)}
                                            </>
                                        ) : (
                                            formatDateForDisplay(dateRange.from)
                                        )
                                        ) : (
                                        <span>Pick a date range</span>
                                        )}
                                    </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0" align="start">
                                    <Calendar
                                        initialFocus
                                        mode="range"
                                        defaultMonth={dateRange?.from}
                                        selected={dateRange}
                                        onSelect={setDateRange}
                                        numberOfMonths={2}
                                    />
                                    </PopoverContent>
                                </Popover>
                            </div>
                         )}
                         {showDateFilter && !isClient && (
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Date Range</label>
                                <Skeleton className="h-10 w-full rounded-md" />
                            </div>
                         )}


                         {showCategoryFilter && (
                             <div className="space-y-2">
                                <label className="text-sm font-medium">Category</label>
                                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Filter by category" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Categories</SelectItem>
                                        {categories.filter(cat => typeof cat === 'string' && cat.trim() !== "").map((cat) => (
                                            <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                             </div>
                         )}

                         {showReqStatusFilter && (
                             <div className="space-y-2">
                                <label className="text-sm font-medium">Requisition Status</label>
                                <Select value={statusFilter} onValueChange={setStatusFilter}>
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Filter by status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {reqStatuses.map((status) => (
                                            <SelectItem key={status} value={status.toLowerCase().replace(' ', '_')}>{status === 'All' ? 'All Statuses' : status}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                             </div>
                         )}

                         {showPOStatusFilter && (
                             <div className="space-y-2">
                                <label className="text-sm font-medium">PO Status</label>
                                <Select value={statusFilter} onValueChange={setStatusFilter}>
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Filter by status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {poStatuses.map((status) => (
                                            <SelectItem key={status} value={status.toLowerCase().replace(' ', '_')}>{status === 'All' ? 'All Statuses' : status}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                             </div>
                         )}
                    </div>


                    <div className="flex justify-end pt-4">
                        <Button
                            onClick={handleGenerateReport}
                            disabled={!selectedReport || isGenerating || !isClient}
                        >
                            <FileDown className="mr-2 h-4 w-4" />
                            {isGenerating ? 'Generating...' : 'Generate Report'}
                        </Button>
                    </div>

                </CardContent>
            </Card>
        </fm.div>
    );
}

