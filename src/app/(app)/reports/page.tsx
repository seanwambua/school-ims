
'use client';

import * as React from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileDown, Calendar as CalendarIcon, BarChart2, Package, Truck, ShoppingCart } from "lucide-react"; // Added specific icons
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format, addDays, isValid, parseISO } from "date-fns"; // For date formatting and validation
import type { DateRange } from "react-day-picker";
import { cn } from "@/lib/utils";
import { ClientOnlyDate } from '@/components/client-only-date'; // Import ClientOnlyDate

// Define report types
const reportTypes = [
  { value: "stock_level", label: "Current Stock Levels", icon: Package },
  { value: "low_stock", label: "Low Stock Report", icon: Package },
  { value: "issuance_summary", label: "Issuance Summary", icon: Truck },
  { value: "requisition_status", label: "Requisition Status Overview", icon: FileText }, // Assuming FileText icon exists
  { value: "po_status", label: "Purchase Order Status", icon: ShoppingCart },
  { value: "inventory_movement", label: "Inventory Movement History", icon: BarChart2 },
  // Add more report types as needed
];

export default function ReportsPage() {
    const [selectedReport, setSelectedReport] = React.useState<string>('');
    const [dateRange, setDateRange] = React.useState<DateRange | undefined>(() => {
      const from = addDays(new Date(), -30);
      const to = new Date();
      return { from, to };
    });
    const [categoryFilter, setCategoryFilter] = React.useState<string>('all');
    const [statusFilter, setStatusFilter] = React.useState<string>('all'); // For Requisition/PO reports
    const [isGenerating, setIsGenerating] = React.useState<boolean>(false);
    const [isClient, setIsClient] = React.useState(false);

    React.useEffect(() => {
        setIsClient(true);
    }, []);

    // Mock data for filters (replace with actual data)
    const categories = ["Stationery", "Cleaning Supplies", "IT Equipment", "Textbooks", "Furniture", "All"];
    const reqStatuses = ["Pending", "Approved", "Issued", "Rejected", "All"];
    const poStatuses = ["Draft", "Pending Approval", "Approved", "Ordered", "Received", "Cancelled", "All"];

    // TODO: Implement report generation logic
    const handleGenerateReport = () => {
        if (!selectedReport) {
            // Add user feedback (e.g., toast notification)
            console.error("Please select a report type.");
            return;
        }
        console.log("Generating Report:", {
            type: selectedReport,
            dateRange,
            category: categoryFilter,
            status: statusFilter,
        });
        setIsGenerating(true);
        // Simulate report generation
        setTimeout(() => {
            setIsGenerating(false);
            // Trigger download or display report logic here
            console.log("Report generated (simulated).");
            // Example: Trigger download
            // window.location.href = '/api/reports/generate?type=...&params=...';
        }, 1500);
    };

    // Determine which filters are relevant based on selected report
    const showDateFilter = ["issuance_summary", "inventory_movement"].includes(selectedReport);
    const showCategoryFilter = ["stock_level", "low_stock", "inventory_movement"].includes(selectedReport);
    const showReqStatusFilter = ["requisition_status"].includes(selectedReport);
    const showPOStatusFilter = ["po_status"].includes(selectedReport);

    const formatDateForDisplay = (date: Date | string | undefined): string => {
      if (!date) return "";
      const dateObj = typeof date === 'string' ? parseISO(date) : date;
      return isValid(dateObj) ? format(dateObj, "LLL dd, y") : "";
    }


    return (
        <>
            <h1 className="text-3xl font-bold mb-6">Analysis & Reports</h1>

            <Card>
                <CardHeader>
                    <CardTitle>Generate Report</CardTitle>
                    <CardDescription>Select report type and filters to generate insights.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    {/* Report Type Selection */}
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

                    {/* Conditional Filters */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {/* Date Range Picker */}
                         {showDateFilter && isClient && ( // Ensure this only renders on client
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
                         {showDateFilter && !isClient && ( // Placeholder for SSR
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Date Range</label>
                                <Button variant="outline" className="w-full justify-start text-left font-normal text-muted-foreground">
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    Loading date range...
                                </Button>
                            </div>
                         )}


                         {/* Category Filter */}
                         {showCategoryFilter && (
                             <div className="space-y-2">
                                <label className="text-sm font-medium">Category</label>
                                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Filter by category" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {categories.map((cat) => (
                                            <SelectItem key={cat} value={cat.toLowerCase().replace(' ', '_')}>{cat === 'All' ? 'All Categories' : cat}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                             </div>
                         )}

                         {/* Requisition Status Filter */}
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

                         {/* PO Status Filter */}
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


                    {/* Generate Button */}
                    <div className="flex justify-end pt-4">
                        <Button
                            onClick={handleGenerateReport}
                            disabled={!selectedReport || isGenerating || !isClient}
                        >
                            <FileDown className="mr-2 h-4 w-4" />
                            {isGenerating ? 'Generating...' : 'Generate Report'}
                        </Button>
                    </div>

                     {/* Placeholder for displaying report results or download link */}
                     {/* <div className="mt-6 border-t pt-6">
                         <h3 className="text-lg font-semibold mb-4">Report Results</h3>
                         <p className="text-muted-foreground">Generated report will appear here...</p>
                         {/* Or display a table/chart based on generated data */}
                     {/* </div> */}

                </CardContent>
            </Card>

            {/* Maybe add a section for saved/scheduled reports later */}
        </>
    );
}

// Assume FileText icon exists or replace it
import { FileText } from 'lucide-react';
