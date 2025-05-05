import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FilePlus, PackageOpen, ShoppingCart, AlertTriangle } from "lucide-react";
import Link from "next/link";
import { IssuanceHistoryChart } from "@/components/issuance-history-chart"; // Import the new chart component

export default function DashboardPage() {
  // Placeholder data - replace with actual data fetching
  const summaryData = {
    lowStockItems: 5,
    pendingRequisitions: 12,
    pendingPOs: 3,
    impromptuIssuesToday: 7,
  };

  // Placeholder issuance data for the chart - replace with actual fetched data
  // Structure: { term: [...], quarterly: [...], halfYearly: [...], yearly: [...] }
  // Example item structure: { period: string, issues: number }
  const issuanceData = {
      term: [ // Example: Assuming 3 terms per year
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
        { period: "2024", issues: 610 }, // Example data points
      ],
   };


  return (
    <>
      <h1 className="text-3xl font-bold mb-6">Dashboard</h1>

      {/* Summary Cards - Adjusted grid for responsiveness */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Items</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{summaryData.lowStockItems}</div>
            <p className="text-xs text-muted-foreground">Items needing reorder</p>
            <Button variant="outline" size="sm" className="mt-4" asChild>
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
             <Button variant="outline" size="sm" className="mt-4" asChild>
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
             <Button variant="outline" size="sm" className="mt-4" asChild>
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
             <Button variant="outline" size="sm" className="mt-4" asChild>
               <Link href="/issuance?type=impromptu&period=today">View Issues</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions & Recent Activity - Adjusted grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 mb-8">
         <Card>
            <CardHeader>
               <CardTitle>Quick Actions</CardTitle>
               <CardDescription>Common tasks at your fingertips.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col space-y-2 sm:flex-row sm:space-y-0 sm:space-x-2">
               <Button asChild>
                  <Link href="/requisitions/new"><FilePlus className="mr-2 h-4 w-4" /> New Requisition</Link>
               </Button>
                <Button variant="secondary" asChild>
                  <Link href="/issuance/new"><PackageOpen className="mr-2 h-4 w-4" /> Issue Item</Link>
               </Button>
               <Button variant="secondary" asChild>
                  <Link href="/inventory/add"><ShoppingCart className="mr-2 h-4 w-4" /> Add Stock</Link>
               </Button>
            </CardContent>
         </Card>
         <Card>
            <CardHeader>
               <CardTitle>Recent Activity</CardTitle>
                 <CardDescription>Latest inventory movements.</CardDescription>
            </CardHeader>
            <CardContent>
               {/* Placeholder for recent activity feed */}
               <ul className="space-y-2 text-sm text-muted-foreground">
                  <li>Item 'Notebooks' stock updated (+50).</li>
                  <li>Requisition #REQ-012 approved.</li>
                  <li>Item 'Pens' issued (10 units) to Grade 5.</li>
                  {/* Add more dynamic items later */}
                </ul>
               {/* <p className="text-sm text-muted-foreground">No recent activity to display.</p> */}
            </CardContent>
         </Card>
      </div>

       {/* Issuance History Chart */}
       <div className="mt-8">
          <Card>
             <CardHeader>
                <CardTitle>Issuance History</CardTitle>
                <CardDescription>Overview of item issuance over selected periods.</CardDescription>
             </CardHeader>
             <CardContent className="pl-2"> {/* Adjusted padding for chart */}
                <IssuanceHistoryChart data={issuanceData} />
             </CardContent>
          </Card>
       </div>
    </>
  );
}