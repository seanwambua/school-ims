import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FilePlus, PackageOpen, ShoppingCart, TrendingUp, AlertTriangle } from "lucide-react";
import Link from "next/link";

export default function DashboardPage() {
  // Placeholder data - replace with actual data fetching
  const summaryData = {
    lowStockItems: 5,
    pendingRequisitions: 12,
    pendingPOs: 3,
    impromptuIssuesToday: 7,
  };

  return (
    <div className="container mx-auto py-8 px-4 md:px-6 lg:px-8">
      <h1 className="text-3xl font-bold mb-6">Dashboard</h1>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-8">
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

      <div className="grid gap-6 md:grid-cols-2">
         <Card>
            <CardHeader>
               <CardTitle>Quick Actions</CardTitle>
               <CardDescription>Common tasks at your fingertips.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col space-y-2 md:flex-row md:space-y-0 md:space-x-2">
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
               <p className="text-sm text-muted-foreground">No recent activity to display.</p>
            </CardContent>
         </Card>
      </div>

       {/* Placeholder for charts/graphs */}
       {/*
       <div className="mt-8">
          <Card>
             <CardHeader>
                <CardTitle>Usage Trends</CardTitle>
                <CardDescription>Monthly item usage overview.</CardDescription>
             </CardHeader>
             <CardContent>
                <PlaceholderChart />
             </CardContent>
          </Card>
       </div>
       */}

    </div>
  );
}

// Placeholder chart component - replace with actual charting library usage
const PlaceholderChart = () => (
   <div className="w-full h-64 bg-secondary rounded-md flex items-center justify-center">
      <p className="text-muted-foreground">Chart Placeholder</p>
   </div>
);

