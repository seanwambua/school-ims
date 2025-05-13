
'use client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button"; 
import { FilePlus, PackageOpen, ShoppingCart, AlertTriangle, FileText, Truck, PackageSearch } from "lucide-react"; 
import Link from "next/link";
import { FulfillmentHistoryChart } from "@/components/fulfillment-history-chart";
import * as React from 'react';
import { useInventoryStore, useRequisitionStore, usePurchaseOrderStore, useFulfillmentStore } from "@/lib/store";
import type { Item, Requisition, PurchaseOrder, Fulfillment } from "@/lib/types";
import { isSameDay, isValid, parseISO } from "date-fns";
import { cn } from "@/lib/utils"; 
import { Skeleton } from "@/components/ui/skeleton"; 
import { logAuditEvent } from '@/lib/audit-logger'; 
import { useToast } from "@/hooks/use-toast";


// Helper function to count fulfillments by period
const countFulfillmentsByPeriod = (fulfillments: Fulfillment[], startDate: Date, endDate: Date): number => {
  if (!Array.isArray(fulfillments) || !(startDate instanceof Date) || !(endDate instanceof Date) || !isValid(startDate) || !isValid(endDate)) {
    logAuditEvent('CALCULATE_FULFILLMENT_CHART_FAILURE', 'Invalid input to countFulfillmentsByPeriod: Invalid dates or fulfillments array.', 'failure', undefined, undefined, {fulfillments, startDate, endDate});
    return 0;
  }
  try {
    return fulfillments.filter(fulfillment => {
      if (!fulfillment || !fulfillment.dateIssued) return false;
      const fulfillmentDate = typeof fulfillment.dateIssued === 'string' ? parseISO(fulfillment.dateIssued) : fulfillment.dateIssued;
      if (!isValid(fulfillmentDate)) return false;
      return fulfillmentDate >= startDate && fulfillmentDate <= endDate;
    }).reduce((sum, fulfillment) => sum + (fulfillment.quantityIssued || 0), 0);
  } catch(e: any) {
    logAuditEvent('CALCULATE_FULFILLMENT_CHART_FAILURE', `Error in countFulfillmentsByPeriod: ${e.message}`, 'failure', undefined, undefined, { error: e, fulfillments, startDate, endDate });
    return 0;
  }
};

const formatDateForActivity = (dateInput: Date | string | undefined): string => {
    if (!dateInput) return 'N/A';
    const dateObj = typeof dateInput === 'string' ? parseISO(dateInput) : dateInput;
    if (!isValid(dateObj)) return 'Invalid Date';
    return dateObj.toLocaleDateString();
};

const getDateForSort = (dateInput: Date | string | undefined): Date => {
    if (!dateInput) return new Date(0); // epoch for sorting if no date
    const dateObj = typeof dateInput === 'string' ? parseISO(dateInput) : dateInput;
    if (!isValid(dateObj)) return new Date(0);
    return dateObj;
};


export default function DashboardPage() {
  const { toast } = useToast();
  const { items: inventoryItems } = useInventoryStore();
  const { requisitions } = useRequisitionStore();
  const { purchaseOrders } = usePurchaseOrderStore();
  const { fulfillments } = useFulfillmentStore();
  const [isClient, setIsClient] = React.useState(false);

  React.useEffect(() => {
    setIsClient(true);
    logAuditEvent('VIEW_DASHBOARD', 'User viewed the main dashboard.');
  }, []);

  const summaryData = React.useMemo(() => {
    if (!isClient) return { lowStockItems: 0, pendingRequisitions: 0, pendingPOs: 0, impromptuFulfillmentsToday: 0, itemsAwaitingDelivery: 0 };
    try {
      const lowStockItems = inventoryItems.filter(item => item && typeof item.quantity === 'number' && typeof item.reorderPoint === 'number' && item.quantity <= item.reorderPoint).length;
      const pendingRequisitions = requisitions.filter(req => req && (req.status === 'Pending' || req.status === 'Approved')).length;
      const pendingPOs = purchaseOrders.filter(po => po && (po.status === 'Pending Approval' || po.status === 'Approved' || po.status === 'Ordered')).length;
      
      const today = new Date();
      const impromptuFulfillmentsToday = fulfillments.filter(fulfillment => {
        if (!fulfillment || fulfillment.type !== 'Impromptu' || !fulfillment.dateIssued) return false;
        const fulfillmentDate = typeof fulfillment.dateIssued === 'string' ? parseISO(fulfillment.dateIssued) : fulfillment.dateIssued;
        return isValid(fulfillmentDate) && isSameDay(fulfillmentDate, today);
      }).length;

      const orderedPOItemRefs = new Set<string>();
      purchaseOrders
          .filter(po => po && po.status === 'Ordered')
          .forEach(po => {
              po.items.forEach(item => {
                  orderedPOItemRefs.add(item.itemId || item.itemName); 
              });
          });
      const itemsAwaitingDeliveryCalc = orderedPOItemRefs.size;

      return {
        lowStockItems,
        pendingRequisitions,
        pendingPOs,
        impromptuFulfillmentsToday,
        itemsAwaitingDelivery: itemsAwaitingDeliveryCalc,
      };
    } catch (error: any) {
      logAuditEvent('CALCULATE_SUMMARY_FAILURE', `Error in dashboard summary calculation: ${error.message}`, 'failure', undefined, undefined, { inventoryItemsCount: inventoryItems?.length, requisitionsCount: requisitions?.length, error });
      if (isClient) { 
        toast({ title: "Dashboard Error", description: "Could not load summary data. Please try refreshing.", variant: "destructive"});
      }
      return { lowStockItems: 0, pendingRequisitions: 0, pendingPOs: 0, impromptuFulfillmentsToday: 0, itemsAwaitingDelivery: 0 };
    }
  }, [isClient, inventoryItems, requisitions, purchaseOrders, fulfillments, toast]);

  const fulfillmentData = React.useMemo(() => {
    if (!isClient || !Array.isArray(fulfillments)) { 
      return { term: [], quarterly: [], halfYearly: [], yearly: [] };
    }
    try {
      const now = new Date();
      const currentYear = now.getFullYear();
      
      return {
        term: [
          { period: `Term 1 ${currentYear}`, issues: countFulfillmentsByPeriod(fulfillments, new Date(currentYear, 0, 1), new Date(currentYear, 3, 30)) },
          { period: `Term 2 ${currentYear}`, issues: countFulfillmentsByPeriod(fulfillments, new Date(currentYear, 4, 1), new Date(currentYear, 7, 31)) },
          { period: `Term 3 ${currentYear}`, issues: countFulfillmentsByPeriod(fulfillments, new Date(currentYear, 8, 1), new Date(currentYear, 11, 31)) },
        ],
        quarterly: [
          { period: `Q1 ${currentYear}`, issues: countFulfillmentsByPeriod(fulfillments, new Date(currentYear, 0, 1), new Date(currentYear, 2, 31)) },
          { period: `Q2 ${currentYear}`, issues: countFulfillmentsByPeriod(fulfillments, new Date(currentYear, 3, 1), new Date(currentYear, 5, 30)) },
          { period: `Q3 ${currentYear}`, issues: countFulfillmentsByPeriod(fulfillments, new Date(currentYear, 6, 1), new Date(currentYear, 8, 30)) },
          { period: `Q4 ${currentYear}`, issues: countFulfillmentsByPeriod(fulfillments, new Date(currentYear, 9, 1), new Date(currentYear, 11, 31)) },
        ],
        halfYearly: [
          { period: `H1 ${currentYear}`, issues: countFulfillmentsByPeriod(fulfillments, new Date(currentYear, 0, 1), new Date(currentYear, 5, 30)) },
          { period: `H2 ${currentYear}`, issues: countFulfillmentsByPeriod(fulfillments, new Date(currentYear, 6, 1), new Date(currentYear, 11, 31)) },
        ],
        yearly: [
          { period: `${currentYear -1}`, issues: countFulfillmentsByPeriod(fulfillments, new Date(currentYear -1, 0, 1), new Date(currentYear -1, 11, 31))},
          { period: `${currentYear}`, issues: countFulfillmentsByPeriod(fulfillments, new Date(currentYear, 0, 1), new Date(currentYear, 11, 31)) },
        ],
      };
    } catch (error: any) {
        logAuditEvent('CALCULATE_FULFILLMENT_CHART_FAILURE', `Error preparing fulfillment chart data: ${error.message}`, 'failure', undefined, undefined, { fulfillmentsCount: fulfillments?.length, error });
        if (isClient) { 
          toast({ title: "Chart Error", description: "Could not load fulfillment history data. Please try refreshing.", variant: "destructive"});
        }
        return { term: [], quarterly: [], halfYearly: [], yearly: [] }; 
    }
  }, [isClient, fulfillments, toast]);


const recentActivities = React.useMemo(() => {
    if (!isClient) return [];
    try {
      const allActivities = [
        ...(inventoryItems || []).map(item => ({
            id: `inv-${item.id}`,
            icon: PackageOpen,
            iconBg: 'bg-green-100', iconColor: 'text-green-800', darkIconBg: 'dark:bg-green-900', darkIconColor: 'dark:text-green-300',
            text: `Item '${item.name}' stock at ${item.quantity}.`,
            time: formatDateForActivity(item.lastUpdated),
            date: getDateForSort(item.lastUpdated)
        })),
        ...(requisitions || []).map(req => ({
            id: `req-${req.id}`,
            icon: FileText,
            iconBg: 'bg-blue-100', iconColor: 'text-blue-800', darkIconBg: 'dark:bg-blue-900', darkIconColor: 'dark:text-blue-300',
            text: `Requisition ${req.requisitionNumber} is ${req.status}.`,
            time: formatDateForActivity(req.dateRequested),
            date: getDateForSort(req.dateRequested)
        })),
        ...(purchaseOrders || []).map(po => ({
            id: `po-${po.id}`,
            icon: ShoppingCart,
            iconBg: 'bg-purple-100', iconColor: 'text-purple-800', darkIconBg: 'dark:bg-purple-900', darkIconColor: 'dark:text-purple-300',
            text: `PO ${po.poNumber} is ${po.status}.`,
            time: formatDateForActivity(po.dateGenerated),
            date: getDateForSort(po.dateGenerated)
        })),
        ...(fulfillments || []).map(fulfillment => ({
            id: `fulfill-${fulfillment.id}`,
            icon: Truck,
            iconBg: 'bg-yellow-100', iconColor: 'text-yellow-800', darkIconBg: 'dark:bg-yellow-900', darkIconColor: 'dark:text-yellow-300',
            text: `Item '${fulfillment.itemName}' fulfilled (${fulfillment.quantityIssued} units) to ${fulfillment.issuedTo.name}.`,
            time: formatDateForActivity(fulfillment.dateIssued),
            date: getDateForSort(fulfillment.dateIssued)
        })),
      ];
      return allActivities.sort((a,b) => b.date.getTime() - a.date.getTime()).slice(0,5);
    } catch (error: any) {
      logAuditEvent('LOAD_RECENT_ACTIVITY_FAILURE', `Error loading recent activities: ${error.message}`, 'failure', undefined, undefined, { inventoryItemsCount: inventoryItems?.length, requisitionsCount: requisitions?.length, fulfillmentsCount: fulfillments?.length, error });
      if (isClient) { 
        toast({ title: "Activity Error", description: "Could not load recent activities. Please try refreshing.", variant: "destructive"});
      }
      return []; 
    }
  }, [isClient, inventoryItems, requisitions, purchaseOrders, fulfillments, toast]);


const ClientOnlyRecentActivity = () => {
  if (!isClient) {
    return (
       <ul className="space-y-3 text-sm text-muted-foreground">
          {Array(3).fill(null).map((_, index) => ( 
             <li key={`skeleton-recent-${index}`} className="flex items-center gap-2">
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
              <span className={cn(activity.iconBg, activity.iconColor, 'p-1 rounded-full', activity.darkIconBg, activity.darkIconColor)}>
                 <activity.icon className="h-4 w-4"/> 
              </span>
              <span className="truncate">{activity.text} <span className="text-xs">({activity.time})</span></span>
           </li>
        ))}
         {recentActivities.length === 0 && <p className="text-sm text-muted-foreground">No recent activity to display.</p>}
     </ul>
  );
};


  return (
    <div className="flex flex-col gap-6 md:gap-8 w-full">

      {/* Summary Cards - Adjusted grid for responsiveness */}
      <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Items</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent className="pt-2"> 
            <div className="text-2xl font-bold text-destructive">
                {isClient ? summaryData.lowStockItems : <Skeleton className="h-8 w-12 inline-block" />}
            </div>
            <p className="text-xs text-muted-foreground">Items needing reorder</p>
            <Button variant="outline" size="sm" className="mt-3 w-full sm:w-auto" asChild>
               <Link href="/inventory?filter=low_stock">View Items</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Requisitions</CardTitle>
            <FilePlus className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="pt-2"> 
            <div className="text-2xl font-bold">
                {isClient ? summaryData.pendingRequisitions : <Skeleton className="h-8 w-12 inline-block" />}
            </div>
            <p className="text-xs text-muted-foreground">Waiting for approval/fulfillment</p>
             <Button variant="outline" size="sm" className="mt-3 w-full sm:w-auto" asChild>
               <Link href="/requisitions?status=pending">View Requisitions</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Purchase Orders</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="pt-2"> 
            <div className="text-2xl font-bold">
                {isClient ? summaryData.pendingPOs : <Skeleton className="h-8 w-12 inline-block" />}
            </div>
            <p className="text-xs text-muted-foreground">Awaiting approval or order</p>
             <Button variant="outline" size="sm" className="mt-3 w-full sm:w-auto" asChild>
               <Link href="/purchase-orders?status=pending">View POs</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Impromptu Fulfillments (Today)</CardTitle>
            <PackageOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="pt-2"> 
            <div className="text-2xl font-bold">
                {isClient ? summaryData.impromptuFulfillmentsToday : <Skeleton className="h-8 w-12 inline-block" />}
            </div>
            <p className="text-xs text-muted-foreground">Items fulfilled without requisition</p>
             <Button variant="outline" size="sm" className="mt-3 w-full sm:w-auto" asChild>
               <Link href="/fulfillment?type=impromptu&period=today">View Fulfillments</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Items Awaiting Delivery</CardTitle>
            <PackageSearch className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="pt-2"> 
            <div className="text-2xl font-bold">
                {isClient ? summaryData.itemsAwaitingDelivery : <Skeleton className="h-8 w-12 inline-block" />}
            </div>
            <p className="text-xs text-muted-foreground">Distinct items on 'Ordered' POs</p>
             <Button variant="outline" size="sm" className="mt-3 w-full sm:w-auto" asChild>
               <Link href="/purchase-orders?status=ordered">View POs</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions & Recent Activity - Adjusted grid */}
      <div className="grid grid-cols-1 gap-4 md:gap-6 md:grid-cols-3">
         <Card className="md:col-span-1">
            <CardHeader>
               <CardTitle>Quick Actions</CardTitle>
               <CardDescription>Common tasks at your fingertips.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col space-y-2 pt-2 px-4 pb-4 sm:px-6 sm:pb-6"> 
              <Link href="/requisitions" className={cn(buttonVariants({ variant: 'default' }), "w-full justify-start")}>
                <FilePlus className="mr-2 h-4 w-4" /> New Requisition
              </Link>
              <Link href="/fulfillment" className={cn(buttonVariants({ variant: 'secondary' }), "w-full justify-start")}>
                <PackageOpen className="mr-2 h-4 w-4" /> Fulfill Item
              </Link>
              <Link href="/inventory" className={cn(buttonVariants({ variant: 'secondary' }), "w-full justify-start")}>
                <ShoppingCart className="mr-2 h-4 w-4" /> Add Stock / Manage
              </Link>
            </CardContent>
         </Card>
         <Card className="md:col-span-2">
            <CardHeader>
               <CardTitle>Recent Activity</CardTitle>
                 <CardDescription>Latest inventory movements and updates.</CardDescription>
            </CardHeader>
            <CardContent className="pt-2 px-4 pb-4 sm:px-6 sm:pb-6"> 
              <ClientOnlyRecentActivity />
            </CardContent>
         </Card>
      </div>

       {/* Fulfillment History Chart */}
       <Card>
          <CardHeader>
             <CardTitle>Fulfillment History</CardTitle>
             <CardDescription>Overview of item fulfillment over selected periods.</CardDescription>
          </CardHeader>
          <CardContent className="p-4 sm:p-6"> {/* Standardized padding */}
            {isClient ? (
              Object.values(fulfillmentData).some(arr => arr.length > 0) || fulfillments.length > 0 ? (
                 <FulfillmentHistoryChart data={fulfillmentData} />
              ) : (
                <p className="text-center text-muted-foreground py-10">No fulfillment data available to display chart.</p>
              )
            ) : (
              <Skeleton className="h-[250px] sm:h-[300px] md:h-[350px] w-full" />
            )}
          </CardContent>
       </Card>
    </div>
  );
}

