
'use client';

import * as React from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import type {
  Requisition,
  Item as InventoryItem,
  RequisitionSummaryItem,
} from '@/lib/types';
import {
  Package,
  AlertTriangle,
  CheckCircle,
  AlertCircle as WarningCircle,
  Printer,
  FileText as SummaryIcon,
  PackageSearch, // New icon for new item requests
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from '@/components/ui/dialog';
import { ClientOnlyDate } from '@/components/client-only-date';
import { cn } from '@/lib/utils';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface RequisitionSummaryCardProps {
  actionableRequisitions: Requisition[];
  inventoryItems: InventoryItem[];
  isLoading?: boolean;
}

const dialogDateOptions: Intl.DateTimeFormatOptions = {
  dateStyle: 'medium',
  timeStyle: 'short',
};

export function RequisitionSummaryCard({
  actionableRequisitions,
  inventoryItems,
  isLoading,
}: RequisitionSummaryCardProps) {
  const [isClient, setIsClient] = React.useState(false);
  const [currentDateTime, setCurrentDateTime] = React.useState<Date | null>(
    null
  );
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);

  React.useEffect(() => {
    setIsClient(true);
    if (isDialogOpen) { 
      setCurrentDateTime(new Date());
    }
  }, [isDialogOpen]);

  const summaryItems = React.useMemo((): RequisitionSummaryItem[] => {
    if (!isClient || !actionableRequisitions || !inventoryItems) return [];

    const aggregatedDemands: Map<
      string,
      {
        itemName: string;
        itemUnit?: string;
        totalRequested: number;
        currentStock: number;
        reorderPoint: number;
        inventoryItemId: string | null; // Can be null for new items
      }
    > = new Map();

    actionableRequisitions.forEach((req) => {
      req.items.forEach((reqItem) => {
        const inventoryItem = inventoryItems.find(
          (inv) => inv.id === reqItem.inventoryItemId || inv.name === reqItem.itemName
        );

        // Use the inventory item's ID if it exists, otherwise a key based on the new item name
        const itemKey = inventoryItem ? inventoryItem.id : `new_${reqItem.itemName}`;
        
        if (aggregatedDemands.has(itemKey)) {
          const existing = aggregatedDemands.get(itemKey)!;
          existing.totalRequested += reqItem.quantityRequested;
        } else {
          aggregatedDemands.set(itemKey, {
            inventoryItemId: inventoryItem?.id || null,
            itemName: reqItem.itemName, // Always use name from requisition for consistency
            itemUnit: inventoryItem?.unit || reqItem.itemUnit,
            totalRequested: reqItem.quantityRequested,
            currentStock: inventoryItem?.quantity ?? 0, // Default to 0 if not in inventory
            reorderPoint: inventoryItem?.reorderPoint || 0,
          });
        }
      });
    });

    const fulfillableMap: Map<string, number> = new Map();
    const tempStockMap: Map<string, number> = new Map(
      inventoryItems.map((item) => [item.id, item.quantity])
    );
    const sortedRequisitions = [...actionableRequisitions].sort(
      (a, b) => new Date(a.dateRequested).getTime() - new Date(b.dateRequested).getTime()
    );

    sortedRequisitions.forEach((req) => {
      req.items.forEach((reqItem) => {
        const inventoryItem = inventoryItems.find(
          (inv) => inv.id === reqItem.inventoryItemId || inv.name === reqItem.itemName
        );
        if (!inventoryItem) return; // Only existing inventory can be fulfilled

        const itemId = inventoryItem.id;
        let fulfillableForThisItem = fulfillableMap.get(itemId) || 0;
        const stockAvailable = tempStockMap.get(itemId) || 0;
        const canFulfillForThisReqItem = Math.min(
          reqItem.quantityRequested,
          stockAvailable
        );

        if (canFulfillForThisReqItem > 0) {
          fulfillableForThisItem += canFulfillForThisReqItem;
          fulfillableMap.set(itemId, fulfillableForThisItem);
          tempStockMap.set(itemId, stockAvailable - canFulfillForThisReqItem);
        }
      });
    });

    return Array.from(aggregatedDemands.values())
      .map((aggItem) => ({
        itemId: aggItem.inventoryItemId, // This will be null for new items
        itemName: aggItem.itemName,
        itemUnit: aggItem.itemUnit,
        totalRequested: aggItem.totalRequested,
        currentStock: aggItem.currentStock,
        reorderPoint: aggItem.reorderPoint,
        // For new items, fulfillable is 0 as they have no stock
        fulfillableBySystemFCFS: aggItem.inventoryItemId ? (fulfillableMap.get(aggItem.inventoryItemId) || 0) : 0,
      }))
      .sort((a, b) => a.itemName.localeCompare(b.itemName));
  }, [isClient, actionableRequisitions, inventoryItems]);

  const getStockStatusBadge = (item: RequisitionSummaryItem) => {
    // If itemId is null, it's a new item request, not an inventory item.
    if (item.itemId === null) {
      return (
        <Badge variant="outline" className="text-xs border-blue-500 text-blue-600 dark:border-blue-400 dark:text-blue-300 print-badge-outline">
          <PackageSearch className="h-3 w-3 mr-1 print-hide-icon" />
          New Item Request
        </Badge>
      );
    }
    if (item.currentStock <= 0)
      return (
        <Badge variant="destructive" className="text-xs print-badge-outline">
          <AlertTriangle className="h-3 w-3 mr-1 print-hide-icon" />
          Out of Stock
        </Badge>
      );
    if (item.currentStock <= item.reorderPoint)
      return (
        <Badge
          variant="outline"
          className="text-xs border-yellow-500 text-yellow-600 dark:border-yellow-400 dark:text-yellow-300 print-badge-outline"
        >
          <WarningCircle className="h-3 w-3 mr-1 print-hide-icon" />
          Low Stock
        </Badge>
      );
    return (
      <Badge variant="success" className="text-xs print-badge-solid">
        <CheckCircle className="h-3 w-3 mr-1 print-hide-icon" />
        In Stock
      </Badge>
    );
  };

  const getFulfillableStatusBadge = (item: RequisitionSummaryItem) => {
    // If it's a new item, it cannot be fulfilled from stock.
    if (item.itemId === null) {
         return (
             <Badge variant="secondary" className="text-xs whitespace-nowrap print-badge-outline">
                 Procurement Needed
             </Badge>
         );
    }
    if (item.fulfillableBySystemFCFS >= item.totalRequested)
      return (
        <Badge variant="success" className="text-xs whitespace-nowrap print-badge-solid">
          <CheckCircle className="h-3 w-3 mr-1 print-hide-icon" />
          Fully Fulfillable
        </Badge>
      );
    if (item.fulfillableBySystemFCFS > 0)
      return (
        <Badge variant="secondary" className="text-xs whitespace-nowrap print-badge-outline">
          <WarningCircle className="h-3 w-3 mr-1 print-hide-icon" />
          Partially ({item.fulfillableBySystemFCFS}/{item.totalRequested})
        </Badge>
      );
    return (
      <Badge variant="destructive" className="text-xs whitespace-nowrap print-badge-outline">
        <AlertTriangle className="h-3 w-3 mr-1 print-hide-icon" />
        Cannot Fulfill
      </Badge>
    );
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

  if (
    !isClient ||
    (summaryItems.length === 0 &&
      actionableRequisitions.length > 0 &&
      !isLoading)
  ) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <SummaryIcon className="mr-2 h-5 w-5" /> Requisition Item Summary
          </CardTitle>
          <CardDescription>
            Overview of all items requested in actionable requisitions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            No items found in actionable requisitions or data is loading.
          </p>
        </CardContent>
      </Card>
    );
  }
  if (!isClient || (actionableRequisitions.length === 0 && !isLoading)) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <SummaryIcon className="mr-2 h-5 w-5" /> Requisition Item Summary
        </CardTitle>
        <CardDescription>
          Aggregated view of items from all actionable requisitions, with stock
          and FCFS fulfillment preview.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {summaryItems.length > 0 ? (
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="w-full sm:w-auto">
                View Summary Slip
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-2xl md:max-w-3xl lg:max-w-4xl printable-slip-dialog-content">
              <DialogHeader className="print-no-border">
                <DialogTitle>Requisition Item Summary Slip</DialogTitle>
                {currentDateTime && (
                  <DialogDescription>
                    Generated on{' '}
                    <ClientOnlyDate
                      date={currentDateTime}
                      options={dialogDateOptions}
                    />
                  </DialogDescription>
                )}
              </DialogHeader>
              <ScrollArea className="max-h-[60vh] md:max-h-[70vh]">
                <div className="p-1 md:p-2" id="requisition-summary-slip-content">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Item Name</TableHead>
                        <TableHead className="text-center">Unit</TableHead>
                        <TableHead className="text-center">Total Requested</TableHead>
                        <TableHead className="text-center">Current Stock</TableHead>
                        <TableHead className="text-center">Stock Status</TableHead>
                        <TableHead className="text-center">FCFS Fulfillable</TableHead>
                        <TableHead className="text-center">Fulfillment Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {summaryItems.map((item) => (
                        <TableRow key={item.itemId || item.itemName} className="break-inside-avoid print-item-card">
                          <TableCell className="font-medium">{item.itemName}</TableCell>
                          <TableCell className="text-center">{item.itemUnit || '-'}</TableCell>
                          <TableCell className="text-center">{item.totalRequested}</TableCell>
                          <TableCell className="text-center">{item.currentStock}</TableCell>
                          <TableCell className="text-center">{getStockStatusBadge(item)}</TableCell>
                          <TableCell className="text-center">{item.fulfillableBySystemFCFS}</TableCell>
                          <TableCell className="text-center">{getFulfillableStatusBadge(item)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </ScrollArea>
              <DialogFooter className="pt-4 flex justify-end print-hide">
                <Button
                  variant="outline"
                  onClick={() => window.print()}
                  size="sm"
                >
                  <Printer className="mr-2 h-4 w-4" /> Print Slip
                </Button>
                <DialogClose asChild>
                  <Button type="button" variant="secondary" size="sm">
                    Close
                  </Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-4">
            No items to display in summary.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
