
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
import { Settings, RefreshCw, LogOut, Shield } from "lucide-react"; // Removed Lock, Unlock
import * as React from "react";
import { siteConfig } from '@/config/site';
import { useToast } from "@/hooks/use-toast";
import { cn, backupAllStoreData } from '@/lib/utils';
import { Skeleton } from './ui/skeleton';
// Removed Progress import as it's no longer used
import {
  useInventoryStore,
  useSettingsStore,
  useRequisitionStore,
  useFulfillmentStore,
  usePurchaseOrderStore,
  useAuditLogStore,
  useUIDialogStore
} from '@/lib/store';
// Removed encryption service imports as they are no longer used for toggling
// import { getEncryptionStatus, encryptAllStoreData, decryptAllStoreData, type EncryptionStatus as LocalStorageEncryptionStatus, type ProgressCallback } from '@/lib/localStorageEncryptionService';


export function UserNav() {
  const { toast } = useToast();
  const [isClient, setIsClient] = React.useState(false);
  const [isRefreshingData, setIsRefreshingData] = React.useState(false);
  // Removed encryption-related states
  // const [encryptionStatus, setEncryptionStatus] = React.useState<LocalStorageEncryptionStatus>('unknown');
  // const [isProcessingEncryption, setIsProcessingEncryption] = React.useState(false);
  // const [encryptionProgress, setEncryptionProgress] = React.useState(0);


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
    // No need to fetch encryption status as it's disabled
  }, []);


  const handleRefreshAllData = async () => {
    if (isRefreshingData || isInventoryImportProcessing || anyStoreLoading) return;

    backupAllStoreData(); // Keep backup functionality
    toast({ title: "Local Data Backed Up", description: "Current local storage data has been saved to a file." });

    setIsRefreshingData(true);
    toast({ title: "Refreshing Data", description: "Reloading data from local storage..." });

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
      toast({ title: "Data Reloaded", description: "All data has been reloaded." });
    } catch (error: any) {
      console.error("Failed to reload data:", error);
      toast({ title: "Reload Failed", description: error.message || "Could not reload all data.", variant: "destructive" });
    } finally {
      setIsRefreshingData(false);
    }
  };

  // Removed handleToggleEncryption function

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
              <AvatarImage src={placeholderUser.imageUrl} alt={placeholderUser.fullName || "User Avatar"} data-ai-hint="user avatar" />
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
          {/* Removed Encryption Toggle MenuItem and Progress Bar */}
          <DropdownMenuItem
            onSelect={(e) => { e.preventDefault(); handleRefreshAllData(); }}
            disabled={isRefreshingData || isInventoryImportProcessing || !isClient || anyStoreLoading }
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
