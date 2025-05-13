
'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Requisition, Item as InventoryItem, RequisitionSummaryItem } from '@/lib/types';
import { Package, AlertTriangle, CheckCircle, AlertCircle as WarningCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';

interface RequisitionSummaryCardProps {
  actionableRequisitions: Requisition[];
  inventoryItems: InventoryItem[];
  isLoading?: boolean;
}

const ITEMS_PER_SUMMARY_PAGE = 5;

export function RequisitionSummaryCard({ actionableRequisitions, inventoryItems, isLoading }: RequisitionSummaryCardProps) {
  const [isClient, setIsClient] = React.useState(false);
  const [currentSummaryPage, setCurrentSummaryPage] = React.useState(1);
  
  React.useEffect(() => {
    setIsClient(true);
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

  const totalSummaryPages = Math.ceil(summaryItems.length / ITEMS_PER_SUMMARY_PAGE);
  const summaryStartIndex = (currentSummaryPage - 1) * ITEMS_PER_SUMMARY_PAGE;
  const summaryEndIndex = summaryStartIndex + ITEMS_PER_SUMMARY_PAGE;
  const currentSummaryDisplayItems = summaryItems.slice(summaryStartIndex, summaryEndIndex);

  const handlePreviousSummaryPage = () => setCurrentSummaryPage((prev) => Math.max(prev - 1, 1));
  const handleNextSummaryPage = () => setCurrentSummaryPage((prev) => Math.min(prev + 1, totalSummaryPages));


  const getStockStatusBadge = (item: RequisitionSummaryItem) => {
    if (item.currentStock <= 0) return <Badge variant="destructive" className="text-xs"><AlertTriangle className="h-3 w-3 mr-1" />Out of Stock</Badge>;
    if (item.currentStock <= item.reorderPoint) return <Badge variant="outline" className="text-xs border-yellow-500 text-yellow-600 dark:border-yellow-400 dark:text-yellow-300"><WarningCircle className="h-3 w-3 mr-1" />Low Stock</Badge>;
    return <Badge variant="success" className="text-xs"><CheckCircle className="h-3 w-3 mr-1" />In Stock</Badge>;
  };

  const getFulfillableStatusBadge = (item: RequisitionSummaryItem) => {
    if (item.fulfillableBySystemFCFS >= item.totalRequested) return <Badge variant="success" className="text-xs whitespace-nowrap"><CheckCircle className="h-3 w-3 mr-1" />Fully Fulfillable</Badge>;
    if (item.fulfillableBySystemFCFS > 0) return <Badge variant="secondary" className="text-xs whitespace-nowrap"><WarningCircle className="h-3 w-3 mr-1" />Partially ({item.fulfillableBySystemFCFS}/{item.totalRequested})</Badge>;
    return <Badge variant="destructive" className="text-xs whitespace-nowrap"><AlertTriangle className="h-3 w-3 mr-1" />Cannot Fulfill</Badge>;
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-3/5 rounded-md" />
          <Skeleton className="h-4 w-4/5 rounded-md" />
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {Array(3).fill(null).map((_, i) => (
              <div key={`skel-summary-${i}`} className="flex justify-between items-center p-2 border rounded-md">
                <Skeleton className="h-5 w-2/5 rounded-md" />
                <Skeleton className="h-5 w-1/5 rounded-md" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!isClient || (summaryItems.length === 0 && actionableRequisitions.length > 0)) {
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
   if (!isClient || actionableRequisitions.length === 0) {
     return null; 
   }


  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center"><Package className="mr-2 h-5 w-5" /> Requisition Item Summary</CardTitle>
        <CardDescription>
          Cumulative overview of items from all actionable requisitions, with stock and FCFS fulfillment preview.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="max-h-[300px] lg:max-h-[400px] pr-3">
          {currentSummaryDisplayItems.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead className="text-right">Requested</TableHead>
                  <TableHead className="text-right hidden sm:table-cell">In Stock</TableHead>
                  <TableHead className="text-right hidden md:table-cell">FCFS Fulfillable</TableHead>
                  <TableHead className="text-center">Status (Stock / FCFS)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {currentSummaryDisplayItems.map((item) => (
                  <TableRow key={item.itemId}>
                    <TableCell className="font-medium truncate max-w-[150px] sm:max-w-xs">
                      {item.itemName}
                      {item.itemUnit && <span className="text-xs text-muted-foreground ml-1">({item.itemUnit})</span>}
                    </TableCell>
                    <TableCell className="text-right">{item.totalRequested}</TableCell>
                    <TableCell className="text-right hidden sm:table-cell">{item.currentStock}</TableCell>
                    <TableCell className="text-right hidden md:table-cell">{item.fulfillableBySystemFCFS}</TableCell>
                    <TableCell className="text-center">
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2">
                            {getStockStatusBadge(item)}
                            {getFulfillableStatusBadge(item)}
                        </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">No items found in actionable requisitions.</p>
          )}
        </ScrollArea>
        {isClient && totalSummaryPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between space-y-2 sm:space-y-0 pt-4">
              <span className="text-sm text-muted-foreground mb-2 sm:mb-0">
                Page {currentSummaryPage} of {totalSummaryPages}
              </span>
              <div className="flex space-x-2">
                <Button variant="outline" size="sm" onClick={handlePreviousSummaryPage} disabled={currentSummaryPage === 1}>
                  <ChevronLeft className="h-4 w-4 md:mr-1" /><span className="hidden md:inline">Previous</span>
                </Button>
                <Button variant="outline" size="sm" onClick={handleNextSummaryPage} disabled={currentSummaryPage === totalSummaryPages}>
                  <span className="hidden md:inline">Next</span><ChevronRight className="h-4 w-4 md:ml-1" />
                </Button>
              </div>
            </div>
          )}
      </CardContent>
    </Card>
  );
}

