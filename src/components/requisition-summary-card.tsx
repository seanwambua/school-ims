'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Requisition, Item as InventoryItem, RequisitionSummaryItem } from '@/lib/types';
import { Package, AlertTriangle, CheckCircle, AlertCircle as WarningCircle, Printer } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ClientOnlyDate } from '@/components/client-only-date';
import { cn } from '@/lib/utils';

interface RequisitionSummaryCardProps {
  actionableRequisitions: Requisition[];
  inventoryItems: InventoryItem[];
  isLoading?: boolean;
}

export function RequisitionSummaryCard({ actionableRequisitions, inventoryItems, isLoading }: RequisitionSummaryCardProps) {
  const [isClient, setIsClient] = React.useState(false);
  const [currentDateTime, setCurrentDateTime] = React.useState<Date | null>(null);
  
  React.useEffect(() => {
    setIsClient(true);
    if (typeof window !== 'undefined') { // Ensure this runs only on client
        setCurrentDateTime(new Date());
    }
  }, []);

  const summaryItems = React.useMemo((): RequisitionSummaryItem[] => {
    if (!isClient || !actionableRequisitions || !inventoryItems) return [];

    const aggregatedDemands: Map<string, { itemName: string; itemUnit?: string; totalRequested: number; currentStock: number; reorderPoint: number; inventoryItemId: string }> = new Map();

    actionableRequisitions.forEach(req => {
      req.items.forEach(reqItem => {
        const inventoryItem = inventoryItems.find(inv => inv.id === reqItem.itemId || inv.name === reqItem.itemName);
        if (!inventoryItem) return; 

        const itemId = inventoryItem.id;
        if (aggregatedDemands.has(itemId)) {
          const existing = aggregatedDemands.get(itemId)!;
          existing.totalRequested += reqItem.quantityRequested;
        } else {
          aggregatedDemands.set(itemId, {
            inventoryItemId: itemId,
            itemName: inventoryItem.name,
            itemUnit: inventoryItem.unit,
            totalRequested: reqItem.quantityRequested,
            currentStock: inventoryItem.quantity,
            reorderPoint: inventoryItem.reorderPoint,
          });
        }
      });
    });

    const fulfillableMap: Map<string, number> = new Map();
    const tempStockMap: Map<string, number> = new Map(inventoryItems.map(item => [item.id, item.quantity]));
    // Sort requisitions by date to ensure FCFS logic is applied chronologically
    const sortedRequisitions = [...actionableRequisitions].sort((a,b) => new Date(a.dateRequested).getTime() - new Date(b.dateRequested).getTime());

    sortedRequisitions.forEach(req => {
      req.items.forEach(reqItem => {
        const inventoryItem = inventoryItems.find(inv => inv.id === reqItem.itemId || inv.name === reqItem.itemName);
        if (!inventoryItem) return;

        const itemId = inventoryItem.id;
        let fulfillableForThisItem = fulfillableMap.get(itemId) || 0;
        const stockAvailable = tempStockMap.get(itemId) || 0;
        const canFulfillForThisReqItem = Math.min(reqItem.quantityRequested, stockAvailable);

        if (canFulfillForThisReqItem > 0) {
          fulfillableForThisItem += canFulfillForThisReqItem;
          fulfillableMap.set(itemId, fulfillableForThisItem);
          tempStockMap.set(itemId, stockAvailable - canFulfillForThisReqItem);
        }
      });
    });
    
    return Array.from(aggregatedDemands.values()).map(aggItem => ({
      itemId: aggItem.inventoryItemId,
      itemName: aggItem.itemName,
      itemUnit: aggItem.itemUnit,
      totalRequested: aggItem.totalRequested,
      currentStock: aggItem.currentStock,
      reorderPoint: aggItem.reorderPoint,
      fulfillableBySystemFCFS: fulfillableMap.get(aggItem.inventoryItemId) || 0,
    })).sort((a,b) => a.itemName.localeCompare(b.itemName));

  }, [isClient, actionableRequisitions, inventoryItems]);


  const getStockStatusBadge = (item: RequisitionSummaryItem) => {
    if (item.currentStock <= 0) return <Badge variant="destructive" className="text-xs"><AlertTriangle className="h-3 w-3 mr-1 print-hide-icon" />Out of Stock</Badge>;
    if (item.currentStock <= item.reorderPoint) return <Badge variant="outline" className="text-xs border-yellow-500 text-yellow-600 dark:border-yellow-400 dark:text-yellow-300"><WarningCircle className="h-3 w-3 mr-1 print-hide-icon" />Low Stock</Badge>;
    return <Badge variant="success" className="text-xs"><CheckCircle className="h-3 w-3 mr-1 print-hide-icon" />In Stock</Badge>;
  };

  const getFulfillableStatusBadge = (item: RequisitionSummaryItem) => {
    if (item.fulfillableBySystemFCFS >= item.totalRequested) return <Badge variant="success" className="text-xs whitespace-nowrap"><CheckCircle className="h-3 w-3 mr-1 print-hide-icon" />Fully Fulfillable</Badge>;
    if (item.fulfillableBySystemFCFS > 0) return <Badge variant="secondary" className="text-xs whitespace-nowrap"><WarningCircle className="h-3 w-3 mr-1 print-hide-icon" />Partially ({item.fulfillableBySystemFCFS}/{item.totalRequested})</Badge>;
    return <Badge variant="destructive" className="text-xs whitespace-nowrap"><AlertTriangle className="h-3 w-3 mr-1 print-hide-icon" />Cannot Fulfill</Badge>;
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-3/5 rounded-md" />
          <Skeleton className="h-4 w-4/5 rounded-md" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-10 w-full rounded-md" />
        </CardContent>
      </Card>
    );
  }

  if (!isClient || (summaryItems.length === 0 && actionableRequisitions.length > 0 && !isLoading)) {
     return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center"><Package className="mr-2 h-5 w-5" /> Requisition Item Summary</CardTitle>
          <CardDescription>Overview of all items requested in actionable requisitions.</CardDescription>
        </CardHeader>
        <CardContent>
            <p className="text-sm text-muted-foreground text-center py-4">No items found in actionable requisitions or data is loading.</p>
        </CardContent>
      </Card>
    );
  }
   if (!isClient || actionableRequisitions.length === 0 && !isLoading) {
     return null; 
   }


  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center"><Package className="mr-2 h-5 w-5" /> Requisition Item Summary</CardTitle>
        <CardDescription>
          Aggregated view of items from all actionable requisitions, with stock and FCFS fulfillment preview.
        </CardDescription>
      </CardHeader>
      <CardContent>
         {summaryItems.length > 0 ? (
            <Popover>
                <PopoverTrigger asChild>
                <Button variant="outline" className="w-full sm:w-auto">
                    View Summary Slip
                </Button>
                </PopoverTrigger>
                <PopoverContent className="w-full max-w-md sm:max-w-lg p-0 printable-slip-content" side="bottom" align="start">
                <ScrollArea className="max-h-[70vh]">
                    <div className="p-6" id="requisition-summary-slip-content">
                    <div className="flex justify-between items-center mb-6 pb-2 border-b">
                        <h3 className="text-xl font-semibold">Requisition Item Summary</h3>
                        {currentDateTime && (
                        <p className="text-xs text-muted-foreground">
                            <ClientOnlyDate date={currentDateTime} options={{ dateStyle: 'medium', timeStyle: 'short' }} />
                        </p>
                        )}
                    </div>
                    
                    <div className="space-y-4">
                        {summaryItems.map((item) => (
                        <div key={item.itemId} className="p-3 border rounded-md bg-background dark:bg-muted/30 break-inside-avoid">
                            <div className="flex justify-between items-start mb-1">
                                <div className="flex-grow">
                                    <p className="font-semibold text-base">{item.itemName} {item.itemUnit && <span className="text-xs text-muted-foreground">({item.itemUnit})</span>}</p>
                                    <p className="text-sm text-muted-foreground">Total Requested: {item.totalRequested}</p>
                                </div>
                                <div className="text-right shrink-0 ml-2">
                                    {getStockStatusBadge(item)}
                                </div>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                                <p className="text-muted-foreground">FCFS Fulfillable: {item.fulfillableBySystemFCFS}</p>
                                {getFulfillableStatusBadge(item)}
                            </div>
                        </div>
                        ))}
                    </div>
                    </div>
                </ScrollArea>
                <div className="p-4 border-t flex justify-end print-hide">
                    <Button onClick={() => window.print()} size="sm">
                    <Printer className="mr-2 h-4 w-4" /> Print Slip
                    </Button>
                </div>
                </PopoverContent>
            </Popover>
         ) : (
            <p className="text-sm text-muted-foreground text-center py-4">No items to display in summary.</p>
         )}
      </CardContent>
    </Card>
  );
}
