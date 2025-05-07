
'use client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FilePlus, PackageOpen, ShoppingCart, AlertTriangle, FileText, Truck } from "lucide-react"; // Import FileText and Truck
import Link from "next/link";
import { IssuanceHistoryChart } from "@/components/issuance-history-chart"; // Import the chart component
import * as React from 'react';


// Placeholder data - replace with actual data fetching
const summaryData = {
  lowStockItems: 5,
  pendingRequisitions: 12,
  pendingPOs: 3,
  impromptuIssuesToday: 7,
};

// Placeholder issuance data for the chart - replace with actual fetched data
const issuanceData = {
    term: [
      { period: "Term 1", issues: 150 },
      { period: "Term 2", issues: 180 },
      { period: "Term 3", issues: 165 },
    ],
    quarterly: [
      { period: "Q1", issues: 120 },
      { period: "Q2", issues: 130 },
      { period: "Q3", issues: 145 },
      { period: "Q4", issues: 150 },
    ],
    halfYearly: [
      { period: "H1", issues: 250 },
      { period: "H2", issues: 295 },
    ],
    yearly: [
      { period: "2023", issues: 545 },
      { period: "2024", issues: 610 },
    ],
 };

// Example Recent Activity data
const recentActivities = [
  { id:1, icon: PackageOpen, iconBg: 'bg-green-100', iconColor: 'text-green-800', darkIconBg: 'dark:bg-green-900', darkIconColor: 'dark:text-green-300', text: "Item 'Notebooks' stock updated (+50).", time: "2 hours ago" },
  { id:2, icon: FileText, iconBg: 'bg-blue-100', iconColor: 'text-blue-800', darkIconBg: 'dark:bg-blue-900', darkIconColor: 'dark:text-blue-300', text: "Requisition #REQ-012 approved.", time: "Yesterday" },
  { id:3, icon: Truck, iconBg: 'bg-yellow-100', iconColor: 'text-yellow-800', darkIconBg: 'dark:bg-yellow-900', darkIconColor: 'dark:text-yellow-300', text: "Item 'Pens' issued (10 units) to Grade 5.", time: "Yesterday" },
];


const ClientOnlyRecentActivity = () => {
  const [isClient, setIsClient] = React.useState(false);

  React.useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient) {
    return (
       <ul className="space-y-3 text-sm text-muted-foreground">
          {recentActivities.map(activity => (
             <li key={activity.id} className="flex items-center gap-2">
                <span className={`${activity.iconBg} ${activity.iconColor} p-1 rounded-full ${activity.darkIconBg} ${activity.darkIconColor}`}>
                   <activity.icon className="h-3 w-3"/>
                </span>
                <span>{activity.text} <span className="text-xs">(Loading time...)</span></span>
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
                 <activity.icon className="h-3 w-3"/>
              </span>
              <span>{activity.text} <span className="text-xs">({activity.time})</span></span>
           </li>
        ))}
         {recentActivities.length === 0 && <p className="text-sm text-muted-foreground">No recent activity to display.</p>}
     </ul>
  );
};


export default function DashboardPage() {
  return (
    <>
      <h1 className="text-3xl font-bold mb-6">Dashboard</h1>

      {/* Summary Cards - Adjusted grid for responsiveness */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6 md:mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Items</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{summaryData.lowStockItems}</div>
            <p className="text-xs text-muted-foreground">Items needing reorder</p>
            <Button variant="outline" size="sm" className="mt-3" asChild>
               <Link href="/inventory?filter=low_stock">View Items</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Requisitions</CardTitle>
            <FilePlus className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summaryData.pendingRequisitions}</div>
            <p className="text-xs text-muted-foreground">Waiting for approval/issuance</p>
             <Button variant="outline" size="sm" className="mt-3" asChild>
               <Link href="/requisitions?status=pending">View Requisitions</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Purchase Orders</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summaryData.pendingPOs}</div>
            <p className="text-xs text-muted-foreground">Awaiting approval or order</p>
             <Button variant="outline" size="sm" className="mt-3" asChild>
               <Link href="/purchase-orders?status=pending">View POs</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Impromptu Issues (Today)</CardTitle>
            <PackageOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summaryData.impromptuIssuesToday}</div>
            <p className="text-xs text-muted-foreground">Items issued without requisition</p>
             <Button variant="outline" size="sm" className="mt-3" asChild>
               <Link href="/issuance?type=impromptu&period=today">View Issues</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions & Recent Activity - Adjusted grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 mb-6 md:mb-8">
         <Card className="lg:col-span-1">
            <CardHeader>
               <CardTitle>Quick Actions</CardTitle>
               <CardDescription>Common tasks at your fingertips.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col space-y-2">
               <Button asChild className="w-full justify-start">
                  <Link href="/requisitions/new"><FilePlus className="mr-2 h-4 w-4" /> New Requisition</Link>
               </Button>
                <Button variant="secondary" asChild className="w-full justify-start">
                  <Link href="/issuance/new"><PackageOpen className="mr-2 h-4 w-4" /> Issue Item</Link>
               </Button>
               <Button variant="secondary" asChild className="w-full justify-start">
                  <Link href="/inventory/add"><ShoppingCart className="mr-2 h-4 w-4" /> Add Stock</Link>
               </Button>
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
             <IssuanceHistoryChart data={issuanceData} />
          </CardContent>
       </Card>
    </>
  );
}
