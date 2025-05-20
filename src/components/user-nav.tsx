
'use client';

import Link from 'next/link';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Settings, RefreshCw, LogOut, ShieldOff } from "lucide-react";
import * as React from "react";
import { siteConfig } from '@/config/site';
import { useToast } from "@/hooks/use-toast";
import { cn, backupAllStoreData } from '@/lib/utils'; // Added backupAllStoreData
import { Skeleton } from './ui/skeleton';
import { Progress } from "@/components/ui/progress";
import {
  useInventoryStore,
  useSettingsStore,
  useRequisitionStore,
  useFulfillmentStore,
  usePurchaseOrderStore,
  useAuditLogStore,
  useUIDialogStore
} from '@/lib/store';

export function UserNav() {
  const { toast } = useToast();

  const [isClient, setIsClient] = React.useState(false);
  // Encryption state is removed
  const [isRefreshingData, setIsRefreshingData] = React.useState(false);

  const fetchInventoryItems = useInventoryStore(state => state.fetchItems);
  const fetchInventoryLocations = useInventoryStore(state => state.fetchLocations);
  const isInventoryStoreLoading = useInventoryStore(state => state.isLoading);

  const fetchSettingsCategories = useSettingsStore(state => state.fetchCategories);
  const fetchSettingsUnits = useSettingsStore(state => state.fetchUnits);
  const fetchSettingsSuppliers = useSettingsStore(state => state.fetchSuppliers);
  const fetchSettingsStaff = useSettingsStore(state => state.fetchStaffMembers);
  const fetchSettingsGrades = useSettingsStore(state => state.fetchGrades);
  const isSettingsStoreLoading = useSettingsStore(state => state.isLoading);

  const fetchRequisitions = useRequisitionStore(state => state.fetchRequisitions);
  const isRequisitionStoreLoading = useRequisitionStore(state => state.isLoading);

  const fetchFulfillments = useFulfillmentStore(state => state.fetchFulfillments);
  const isFulfillmentStoreLoading = useFulfillmentStore(state => state.isLoading);

  const fetchPurchaseOrders = usePurchaseOrderStore(state => state.fetchPurchaseOrders);
  const isPurchaseOrderStoreLoading = usePurchaseOrderStore(state => state.isLoading);

  const fetchAuditLogs = useAuditLogStore(state => state.fetchLogs);
  const isAuditLogStoreLoading = useAuditLogStore(state => state.isLoading);

  const isInventoryImportProcessing = useUIDialogStore(state => state.isInventoryImportProcessing);

  React.useEffect(() => {
    setIsClient(true);
  }, []);

  const handleRefreshAllData = () => {
    if (isRefreshingData || isInventoryImportProcessing || anyStoreLoading) return;

    // Backup data BEFORE fetching new data
    backupAllStoreData(); // Call the backup function
    toast({ title: "Local Data Backed Up", description: "Current local storage data has been saved to a file." });


    setIsRefreshingData(true);
    toast({ title: "Refreshing Data", description: "Fetching latest data from the server..." });

    setTimeout(async () => {
      const localInventoryBeforeFetch = useInventoryStore.getState().items.map(item => ({ id: item.id, name: item.name, quantity: item.quantity }));

      try {
        await Promise.all([
          fetchInventoryItems(),
          fetchInventoryLocations(),
          fetchSettingsCategories(),
          fetchSettingsUnits(),
          fetchSettingsSuppliers(),
          fetchSettingsStaff(),
          fetchSettingsGrades(),
          fetchRequisitions(),
          fetchFulfillments(),
          fetchPurchaseOrders(),
          fetchAuditLogs(),
        ]);

        const cloudInventory = useInventoryStore.getState().items;
        if (localInventoryBeforeFetch.length > 0 && cloudInventory.length > 0) {
          const firstLocalItem = localInventoryBeforeFetch[0];
          const firstCloudItem = cloudInventory.find(item => item.id === firstLocalItem.id);

          if (firstCloudItem && firstLocalItem.quantity !== firstCloudItem.quantity) {
            const userConfirmed = window.confirm(
              `Data for item '${firstCloudItem.name}' differs. Cloud has: ${firstCloudItem.quantity}, Local had: ${firstLocalItem.quantity}. Overwrite local with cloud version?`
            );
            if (userConfirmed) {
              console.log("User chose to use cloud data. Store is already updated.");
              toast({ title: "Sync Conflict", description: `Used cloud data for item '${firstCloudItem.name}'. Local data was overwritten.` });
            } else {
              console.log("User chose to keep local data (Note: Store currently reflects cloud data due to fetch implementation).");
              toast({ title: "Sync Conflict", description: `User chose to keep local data for item '${firstCloudItem.name}'. (Note: UI reflects cloud data until next local save or refresh).`, variant: "default", duration: 7000 });
            }
          }
        }
        toast({ title: "Data Refreshed", description: "All data has been updated from the server." });
      } catch (error: any) {
        console.error("Failed to refresh data:", error);
        toast({ title: "Refresh Failed", description: error.message || "Could not refresh all data.", variant: "destructive" });
      } finally {
        setIsRefreshingData(false);
      }
    }, 0);
  };

  if (!isClient) {
    return <Skeleton className="h-8 w-8 rounded-full" />;
  }

  const anyStoreLoading =
    isInventoryStoreLoading ||
    isSettingsStoreLoading ||
    isRequisitionStoreLoading ||
    isFulfillmentStoreLoading ||
    isPurchaseOrderStoreLoading ||
    isAuditLogStoreLoading;

  const placeholderUser = {
    fullName: "Admin User",
    primaryEmailAddress: { emailAddress: "admin@schoolflow.dev" },
    imageUrl: "https://placehold.co/100x100.png"
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="relative h-8 w-8 rounded-full">
            <Avatar className="h-8 w-8">
              <AvatarImage src={placeholderUser.imageUrl} alt={placeholderUser.fullName || "User Avatar"} />
              <AvatarFallback>{placeholderUser.fullName?.charAt(0) || 'A'}</AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-64" align="end" forceMount>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none">{placeholderUser.fullName}</p>
              <p className="text-xs leading-none text-muted-foreground">
                {placeholderUser.primaryEmailAddress.emailAddress}
              </p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
             {siteConfig.userNav.filter(item => item.action !== 'logout' && item.action !== 'encryption_toggle' && item.action !== 'refresh_data').map((item) => (
                item.href && (
                  <DropdownMenuItem key={item.title} asChild>
                    <Link href={item.href}>
                      {item.icon && <item.icon className="mr-2 h-4 w-4" />}
                      <span>{item.title}</span>
                    </Link>
                  </DropdownMenuItem>
                )
            ))}
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={(e) => { e.preventDefault(); setTimeout(handleRefreshAllData, 0); }}
            disabled={isRefreshingData || isInventoryImportProcessing || !isClient || anyStoreLoading}
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshingData ? 'animate-spin' : ''}`} />
            <span>{isRefreshingData ? "Refreshing..." : "Refresh Data"}</span>
          </DropdownMenuItem>
           <DropdownMenuSeparator />
           <DropdownMenuItem onSelect={() => {
             toast({ title: "Signed Out", description: "You have been signed out."});
             if (typeof window !== 'undefined') {
                localStorage.clear();
                window.location.href = '/';
             }
           }}>
            <LogOut className="mr-2 h-4 w-4" />
            <span>Log out</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
