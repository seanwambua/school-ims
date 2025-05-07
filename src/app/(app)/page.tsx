

'use client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button"; 
import { FilePlus, PackageOpen, ShoppingCart, AlertTriangle, FileText, Truck, Copy } from "lucide-react"; 
import Link from "next/link";
import { IssuanceHistoryChart } from "@/components/issuance-history-chart"; 
import * as React from 'react';
import { useInventoryStore, useRequisitionStore, usePurchaseOrderStore, useIssuanceStore } from "@/lib/store";
import type { Item, Requisition, PurchaseOrder, Issue } from "@/lib/types";
import { isSameDay } from "date-fns";
import { cn } from "@/lib/utils"; 
import { Skeleton } from "@/components/ui/skeleton"; 
import { logAuditEvent } from "@/lib/audit-logger"; // This will now use console
import { useToast } from "@/hooks/use-toast";


// Helper function to count issues by period
const countIssuesByPeriod = (issues: Issue[], startDate: Date, endDate: Date): number => {
  if (!Array.isArray(issues) || !(startDate instanceof Date) || !(endDate instanceof Date)) {
    // logAuditEvent('CALCULATE_ISSUANCE_CHART_FAILURE', 'Invalid input to countIssuesByPeriod.', 'failure');
    console.error('[AUDIT] CALCULATE_ISSUANCE_CHART_FAILURE: Invalid input to countIssuesByPeriod.', {issues, startDate, endDate});
    return 0;
  }
  try {
    return issues.filter(issue => {
      if (!issue || !(issue.dateIssued instanceof Date)) return false;
      const issueDate = new Date(issue.dateIssued);
      return issueDate >= startDate && issueDate <= endDate;
    }).reduce((sum, issue) => sum + (issue.quantityIssued || 0), 0);
  } catch(e: any) {
    // logAuditEvent('CALCULATE_ISSUANCE_CHART_FAILURE', `Error in countIssuesByPeriod: ${e.message}`, 'failure');
    console.error(`[AUDIT] CALCULATE_ISSUANCE_CHART_FAILURE: Error in countIssuesByPeriod: ${e.message}`, e);
    return 0;
  }
};


export default function DashboardPage() {
  const { toast } = useToast();
  const { items: inventoryItems } = useInventoryStore();
  const { requisitions } = useRequisitionStore();
  const { purchaseOrders } = usePurchaseOrderStore();
  const { issues } = useIssuanceStore();
  const [isClient, setIsClient] = React.useState(false);

  React.useEffect(() => {
    setIsClient(true);
    // logAuditEvent('VIEW_DASHBOARD', 'User viewed the main dashboard.', 'info');
    console.log('[AUDIT] VIEW_DASHBOARD: User viewed the main dashboard.');
  }, []);

  const summaryData = React.useMemo(() => {
    try {
      const lowStockItems = inventoryItems.filter(item => item && typeof item.quantity === 'number' && typeof item.reorderPoint === 'number' && item.quantity <= item.reorderPoint).length;
      const pendingRequisitions = requisitions.filter(req => req && (req.status === 'Pending' || req.status === 'Approved')).length;
      const pendingPOs = purchaseOrders.filter(po => po && (po.status === 'Pending Approval' || po.status === 'Approved' || po.status === 'Ordered')).length;
      
      const today = new Date();
      const impromptuIssuesToday = issues.filter(issue => 
        issue && issue.type === 'Impromptu' && issue.dateIssued && isSameDay(new Date(issue.dateIssued), today)
      ).length;

      return {
        lowStockItems,
        pendingRequisitions,
        pendingPOs,
        impromptuIssuesToday,
      };
    } catch (error: any) {
      console.error("Error calculating summary data:", error);
      // logAuditEvent('CALCULATE_SUMMARY_FAILURE', `Error in dashboard summary calculation: ${error.message}`, 'failure', 'System', undefined, { inventoryItemsCount: inventoryItems?.length, requisitionsCount: requisitions?.length });
      console.error(`[AUDIT] CALCULATE_SUMMARY_FAILURE: Error in dashboard summary calculation: ${error.message}`, { inventoryItemsCount: inventoryItems?.length, requisitionsCount: requisitions?.length, error });
      toast({ title: "Dashboard Error", description: "Could not load summary data. Please try refreshing.", variant: "destructive"});
      return { lowStockItems: 0, pendingRequisitions: 0, pendingPOs: 0, impromptuIssuesToday: 0 }; // Fallback
    }
  }, [inventoryItems, requisitions, purchaseOrders, issues, toast]);

  const issuanceData = React.useMemo(() => {
    try {
      const now = new Date();
      const currentYear = now.getFullYear();
      if (!Array.isArray(issues)) {
        throw new Error("Issues data is not an array.");
      }
      return {
        term: [
          { period: `Term 1 ${currentYear}`, issues: countIssuesByPeriod(issues, new Date(currentYear, 0, 1), new Date(currentYear, 3, 30)) },
          { period: `Term 2 ${currentYear}`, issues: countIssuesByPeriod(issues, new Date(currentYear, 4, 1), new Date(currentYear, 7, 31)) },
          { period: `Term 3 ${currentYear}`, issues: countIssuesByPeriod(issues, new Date(currentYear, 8, 1), new Date(currentYear, 11, 31)) },
        ],
        quarterly: [
          { period: `Q1 ${currentYear}`, issues: countIssuesByPeriod(issues, new Date(currentYear, 0, 1), new Date(currentYear, 2, 31)) },
          { period: `Q2 ${currentYear}`, issues: countIssuesByPeriod(issues, new Date(currentYear, 3, 1), new Date(currentYear, 5, 30)) },
          { period: `Q3 ${currentYear}`, issues: countIssuesByPeriod(issues, new Date(currentYear, 6, 1), new Date(currentYear, 8, 30)) },
          { period: `Q4 ${currentYear}`, issues: countIssuesByPeriod(issues, new Date(currentYear, 9, 1), new Date(currentYear, 11, 31)) },
        ],
        halfYearly: [
          { period: `H1 ${currentYear}`, issues: countIssuesByPeriod(issues, new Date(currentYear, 0, 1), new Date(currentYear, 5, 30)) },
          { period: `H2 ${currentYear}`, issues: countIssuesByPeriod(issues, new Date(currentYear, 6, 1), new Date(currentYear, 11, 31)) },
        ],
        yearly: [
          { period: `${currentYear -1}`, issues: countIssuesByPeriod(issues, new Date(currentYear -1, 0, 1), new Date(currentYear -1, 11, 31))},
          { period: `${currentYear}`, issues: countIssuesByPeriod(issues, new Date(currentYear, 0, 1), new Date(currentYear, 11, 31)) },
        ],
      };
    } catch (error: any) {
        console.error("Error calculating issuance data:", error);
        // logAuditEvent('CALCULATE_ISSUANCE_CHART_FAILURE', `Error preparing issuance chart data: ${error.message}`, 'failure', 'System', undefined, { issuesCount: issues?.length });
        console.error(`[AUDIT] CALCULATE_ISSUANCE_CHART_FAILURE: Error preparing issuance chart data: ${error.message}`, { issuesCount: issues?.length, error });
        toast({ title: "Chart Error", description: "Could not load issuance history data. Please try refreshing.", variant: "destructive"});
        return { term: [], quarterly: [], halfYearly: [], yearly: [] }; // Fallback
    }
  }, [issues, toast]);


  const recentActivities = React.useMemo(() => {
    try {
      const allActivities = [
        ...(inventoryItems || []).slice(0,2).map(item => ({
            id: `inv-${item.id}`,
            icon: PackageOpen,
            iconBg: 'bg-green-100', iconColor: 'text-green-800', darkIconBg: 'dark:bg-green-900', darkIconColor: 'dark:text-green-300',
            text: `Item '${item.name}' stock at ${item.quantity}.`,
            time: item.lastUpdated ? new Date(item.lastUpdated).toLocaleDateString() : 'N/A', 
            date: item.lastUpdated ? new Date(item.lastUpdated) : new Date(0)
        })),
        ...(requisitions || []).slice(0,2).map(req => ({
            id: `req-${req.id}`,
            icon: FileText,
            iconBg: 'bg-blue-100', iconColor: 'text-blue-800', darkIconBg: 'dark:bg-blue-900', darkIconColor: 'dark:text-blue-300',
            text: `Requisition ${req.requisitionNumber} is ${req.status}.`,
            time: req.dateRequested ? new Date(req.dateRequested).toLocaleDateString() : 'N/A',
            date: req.dateRequested ? new Date(req.dateRequested) : new Date(0)
        })),
        ...(issues || []).slice(0,1).map(iss => ({
            id: `iss-${iss.id}`,
            icon: Truck,
            iconBg: 'bg-yellow-100', iconColor: 'text-yellow-800', darkIconBg: 'dark:bg-yellow-900', darkIconColor: 'dark:text-yellow-300',
            text: `Item '${iss.itemName}' issued (${iss.quantityIssued} units) to ${iss.issuedTo.name}.`,
            time: iss.dateIssued ? new Date(iss.dateIssued).toLocaleDateString() : 'N/A',
            date: iss.dateIssued ? new Date(iss.dateIssued) : new Date(0)
        })),
      ];
      return allActivities.sort((a,b) => b.date.getTime() - a.date.getTime()).slice(0,5);
    } catch (error: any) {
      console.error("Error compiling recent activities:", error);
      // logAuditEvent('LOAD_RECENT_ACTIVITY_FAILURE', `Error loading recent activities: ${error.message}`, 'failure', 'System', undefined, { inventoryItemsCount: inventoryItems?.length, requisitionsCount: requisitions?.length, issuesCount: issues?.length });
      console.error(`[AUDIT] LOAD_RECENT_ACTIVITY_FAILURE: Error loading recent activities: ${error.message}`, { inventoryItemsCount: inventoryItems?.length, requisitionsCount: requisitions?.length, issuesCount: issues?.length, error });
      toast({ title: "Activity Error", description: "Could not load recent activities. Please try refreshing.", variant: "destructive"});
      return []; // Fallback
    }
  }, [inventoryItems, requisitions, issues, toast]);


const ClientOnlyRecentActivity = () => {
  const [isClientActivity, setIsClientActivity] = React.useState(false);

  React.useEffect(() => {
    setIsClientActivity(true);
  }, []);

  if (!isClientActivity) {
    return (
       <ul className="space-y-3 text-sm text-muted-foreground">
          {Array(3).fill(null).map((_, index) => ( 
             <li key={`skeleton-${index}`} className="flex items-center gap-2">
                <Skeleton className="p-1 rounded-full w-5 h-5" />
                <Skeleton className="h-4 w-3/4 rounded" />
             </li>
          ))}
       </ul>
    );
  }

  return (
     <ul className="space-y-3 text-sm text-muted-foreground">
        {recentActivities.map(activity => (
           <li key={activity.id} className="flex items-center gap-2">
              <span className={`${activity.iconBg} ${activity.iconColor} p-1 rounded-full ${activity.darkIconBg} ${activity.darkIconColor}`}>
                 <activity.icon className="h-4 w-4"/> 
              </span>
              <span>{activity.text} <span className="text-xs">({activity.time})</span></span>
           </li>
        ))}
         {recentActivities.length === 0 && <p className="text-sm text-muted-foreground">No recent activity to display.</p>}
     </ul>
  );
};


  return (
    <>
      <h1 className="text-3xl font-bold mb-6">Dashboard</h1>

      {/* Summary Cards - Adjusted grid for responsiveness */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 mb-6 md:mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Items</CardTitle>
            <div className="flex items-center gap-1">
                <AlertTriangle className="h-4 w-4 text-destructive" />
                <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-foreground" aria-label="Copy low stock items count">
                    <Copy className="h-3 w-3" />
                </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">
                {isClient ? summaryData.lowStockItems : <Skeleton className="h-8 w-12 inline-block" />}
            </div>
            <p className="text-xs text-muted-foreground">Items needing reorder</p>
            {isClient && <p className="text-xs text-muted-foreground mt-1">Metric Size: {summaryData.lowStockItems}</p>}
            <Button variant="outline" size="sm" className="mt-3" asChild>
               <Link href="/inventory?filter=low_stock">View Items</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Requisitions</CardTitle>
             <div className="flex items-center gap-1">
                <FilePlus className="h-4 w-4 text-muted-foreground" />
                <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-foreground" aria-label="Copy pending requisitions count">
                    <Copy className="h-3 w-3" />
                </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
                {isClient ? summaryData.pendingRequisitions : <Skeleton className="h-8 w-12 inline-block" />}
            </div>
            <p className="text-xs text-muted-foreground">Waiting for approval/issuance</p>
            {isClient && <p className="text-xs text-muted-foreground mt-1">Metric Size: {summaryData.pendingRequisitions}</p>}
             <Button variant="outline" size="sm" className="mt-3" asChild>
               <Link href="/requisitions?status=pending">View Requisitions</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Purchase Orders</CardTitle>
            <div className="flex items-center gap-1">
                <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                 <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-foreground" aria-label="Copy pending purchase orders count">
                    <Copy className="h-3 w-3" />
                </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
                {isClient ? summaryData.pendingPOs : <Skeleton className="h-8 w-12 inline-block" />}
            </div>
            <p className="text-xs text-muted-foreground">Awaiting approval or order</p>
            {isClient && <p className="text-xs text-muted-foreground mt-1">Metric Size: {summaryData.pendingPOs}</p>}
             <Button variant="outline" size="sm" className="mt-3" asChild>
               <Link href="/purchase-orders?status=pending">View POs</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Impromptu Issues (Today)</CardTitle>
            <div className="flex items-center gap-1">
                <PackageOpen className="h-4 w-4 text-muted-foreground" />
                 <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-foreground" aria-label="Copy impromptu issues count">
                    <Copy className="h-3 w-3" />
                </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
                {isClient ? summaryData.impromptuIssuesToday : <Skeleton className="h-8 w-12 inline-block" />}
            </div>
            <p className="text-xs text-muted-foreground">Items issued without requisition</p>
            {isClient && <p className="text-xs text-muted-foreground mt-1">Metric Size: {summaryData.impromptuIssuesToday}</p>}
             <Button variant="outline" size="sm" className="mt-3" asChild>
               <Link href="/issuance?type=impromptu&period=today">View Issues</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions & Recent Activity - Adjusted grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 mb-6 md:mb-8">
         <Card className="lg:col-span-1">
            <CardHeader>
               <CardTitle>Quick Actions</CardTitle>
               <CardDescription>Common tasks at your fingertips.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col space-y-2">
              <Link href="/requisitions/new" className={cn(buttonVariants({ variant: 'default' }), "w-full justify-start")}>
                <FilePlus className="mr-2 h-4 w-4" /> New Requisition
              </Link>
              <Link href="/issuance/new" className={cn(buttonVariants({ variant: 'secondary' }), "w-full justify-start")}>
                <PackageOpen className="mr-2 h-4 w-4" /> Issue Item
              </Link>
              <Link href="/inventory" className={cn(buttonVariants({ variant: 'secondary' }), "w-full justify-start")}>
                <ShoppingCart className="mr-2 h-4 w-4" /> Add Stock
              </Link>
            </CardContent>
         </Card>
         <Card className="lg:col-span-2">
            <CardHeader>
               <CardTitle>Recent Activity</CardTitle>
                 <CardDescription>Latest inventory movements.</CardDescription>
            </CardHeader>
            <CardContent>
              <ClientOnlyRecentActivity />
            </CardContent>
         </Card>
      </div>

       {/* Issuance History Chart */}
       <Card>
          <CardHeader>
             <CardTitle>Issuance History</CardTitle>
             <CardDescription>Overview of item issuance over selected periods.</CardDescription>
          </CardHeader>
          <CardContent className="pl-2 pr-4 md:pr-6"> {/* Adjusted padding for chart responsiveness */}
            {isClient ? (
              Object.values(issuanceData).some(arr => arr.length > 0) ? (
                 <IssuanceHistoryChart data={issuanceData} />
              ) : (
                <p className="text-center text-muted-foreground py-10">No issuance data available to display chart.</p>
              )
            ) : (
              <Skeleton className="h-[250px] sm:h-[300px] w-full" />
            )}
          </CardContent>
       </Card>
    </>
  );
}
