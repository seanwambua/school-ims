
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
import { Settings, Shield, ShieldOff, RefreshCw, History, LogOut } from "lucide-react"; 
import * as React from "react";
import { siteConfig } from '@/config/site';
import { useToast } from "@/hooks/use-toast";
import { cn } from '@/lib/utils';
import { Skeleton } from './ui/skeleton';
import { getEncryptionStatus, encryptAllStoreData, decryptAllStoreData, type EncryptionStatus as LocalStorageEncryptionStatus, type ProgressCallback } from '@/lib/localStorageEncryptionService';
import { Progress } from "@/components/ui/progress";
import { useInventoryStore, useSettingsStore, useRequisitionStore, useFulfillmentStore, usePurchaseOrderStore, useAuditLogStore } from '@/lib/store';
import type { Item } from '@/lib/types';

export function UserNav() {
  const { toast } = useToast();
  const [isClient, setIsClient] = React.useState(false);
  const [encryptionStatus, setEncryptionStatus] = React.useState<LocalStorageEncryptionStatus>('unknown');
  const [isProcessingEncryption, setIsProcessingEncryption] = React.useState(false);
  const [isRefreshingData, setIsRefreshingData] = React.useState(false);
  const [encryptionProgress, setEncryptionProgress] = React.useState(0);

  // Get store fetch actions
  const fetchInventoryItems = useInventoryStore(state => state.fetchItems);
  const fetchInventoryLocations = useInventoryStore(state => state.fetchLocations);
  const fetchSettingsCategories = useSettingsStore(state => state.fetchCategories);
  const fetchSettingsUnits = useSettingsStore(state => state.fetchUnits);
  const fetchSettingsSuppliers = useSettingsStore(state => state.fetchSuppliers);
  const fetchSettingsStaff = useSettingsStore(state => state.fetchStaffMembers);
  const fetchSettingsGrades = useSettingsStore(state => state.fetchGrades);
  const fetchRequisitions = useRequisitionStore(state => state.fetchRequisitions);
  const fetchFulfillments = useFulfillmentStore(state => state.fetchFulfillments);
  const fetchPurchaseOrders = usePurchaseOrderStore(state => state.fetchPurchaseOrders);
  const fetchAuditLogs = useAuditLogStore(state => state.fetchLogs);


  React.useEffect(() => {
    setIsClient(true);
    if (typeof window !== 'undefined') {
      setEncryptionStatus(getEncryptionStatus());
    }
  }, []);

  const handleToggleEncryption = async () => {
    if (typeof window === 'undefined' || isProcessingEncryption || isRefreshingData) return;
    
    setIsProcessingEncryption(true);
    setEncryptionProgress(0);
    const currentStatus = getEncryptionStatus(); 
    let result: { success: boolean; message: string } = { success: false, message: "Unknown error during encryption toggle."};

    const progressCb: ProgressCallback = (progress) => {
      setEncryptionProgress(progress);
    };

    try {
      if (currentStatus === 'decrypted' || currentStatus === 'unknown') {
        result = encryptAllStoreData(progressCb);
      } else {
        result = decryptAllStoreData(progressCb);
      }

      const newStatus = getEncryptionStatus();
      setEncryptionStatus(newStatus); 

      if (result.success) {
        toast({ title: "Storage Encryption", description: `${result.message}` });
         setTimeout(() => window.location.reload(), 2500);
      } else {
        toast({ title: "Storage Encryption Error", description: result.message, variant: "destructive" });
      }
    } catch (error: any) {
        toast({ title: "Encryption Operation Failed", description: error.message || "An unexpected error occurred.", variant: "destructive" });
        setEncryptionStatus(getEncryptionStatus()); 
    } finally {
        setTimeout(() => {
            setIsProcessingEncryption(false);
            setEncryptionProgress(0);
        }, result && result.success ? 2500 : 500); 
    }
  };

  const handleRefreshAllData = async () => {
    if (isProcessingEncryption || isRefreshingData) return;
    setIsRefreshingData(true);
    toast({ title: "Refreshing Data", description: "Fetching latest data from the server..." });

    const localInventoryBeforeFetch = useInventoryStore.getState().items;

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

      const cloudInventory = useInventoryStore.getState().items; // Get items after fetch

      // Simplified conflict detection (example for the first item's quantity)
      if (localInventoryBeforeFetch.length > 0 && cloudInventory.length > 0) {
        const localFirstItem = localInventoryBeforeFetch[0] as Item | undefined; // Type assertion
        const cloudFirstItem = cloudInventory[0] as Item | undefined; // Type assertion

        if (localFirstItem && cloudFirstItem && localFirstItem.quantity !== cloudFirstItem.quantity) {
          const userChoice = window.confirm(
            `Data for item '${localFirstItem.name}' differs.\n` +
            `Server version has quantity: ${cloudFirstItem.quantity}.\n` +
            `Your local cache had quantity: ${localFirstItem.quantity}.\n\n` +
            `Do you want to use the version from the server (OK) or keep your local version (Cancel)?\n` +
            `(Note: Keeping local currently means the display will update to server version, but a real 'keep local' would require pushing changes up).`
          );
          if (userChoice) {
            console.log("User chose to use cloud data for the conflicting item (store already updated by fetch).");
            // Potentially trigger a specific "force_overwrite_local_with_cloud" action if needed for other items
          } else {
            console.log("User chose to 'keep local data' for the conflicting item. (Note: Store currently reflects cloud data due to fetch implementation. A push mechanism for local changes would be needed).");
            // Here, you would ideally revert the store state for localFirstItem.id to localFirstItem
            // OR call an API to push localFirstItem to the server.
            // For this example, we just log.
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
  };

  const getEncryptionIcon = () => {
    if (!isClient || encryptionStatus === 'unknown' || (isProcessingEncryption && encryptionProgress < 100)) return <RefreshCw className="mr-2 h-4 w-4 animate-spin" />;
    return encryptionStatus === 'encrypted' ? <Shield className="mr-2 h-4 w-4 text-primary" /> : <ShieldOff className="mr-2 h-4 w-4 text-muted-foreground" />;
  };

  const getEncryptionText = () => {
    if (!isClient || encryptionStatus === 'unknown') return "Checking Encryption...";
    if (isProcessingEncryption) {
        const actionText = encryptionStatus === 'encrypted' || (getEncryptionStatus() === 'decrypted' && encryptionProgress > 0 && encryptionProgress < 100) ? "Decrypting" : "Encrypting";
        return `${actionText}... ${encryptionProgress}%`;
    }
    return encryptionStatus === 'encrypted' ? "Decrypt Storage" : "Encrypt Storage";
  };

   const getEncryptionStatusText = () => {
    if (!isClient || encryptionStatus === 'unknown') return "Status: Unknown";
    if (isProcessingEncryption && encryptionProgress < 100) return `Status: Processing...${encryptionProgress}%`;
    return encryptionStatus === 'encrypted' ? "Status: Encrypted" : "Status: Decrypted";
  };

  if (!isClient) { 
    return <Skeleton className="h-8 w-8 rounded-full" />; 
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className={cn("relative h-8 w-8 rounded-full", encryptionStatus === 'encrypted' && "ring-2 ring-primary/50")}>
            <Avatar className="h-8 w-8">
              <AvatarImage src="https://placehold.co/32x32.png" alt="User Avatar" data-ai-hint="user avatar" />
              <AvatarFallback>U</AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-64" align="end" forceMount>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none">Admin User</p>
              <p className="text-xs leading-none text-muted-foreground">
                admin@schoolflow.dev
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
            onSelect={(e) => { e.preventDefault(); handleRefreshAllData(); }} 
            disabled={isRefreshingData || isProcessingEncryption || !isClient}
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshingData ? 'animate-spin' : ''}`} />
            <span>{isRefreshingData ? "Refreshing..." : "Refresh Data"}</span>
          </DropdownMenuItem>
           <DropdownMenuItem 
            onSelect={(e) => { e.preventDefault(); handleToggleEncryption(); }} 
            disabled={isProcessingEncryption || isRefreshingData || !isClient || encryptionStatus === 'unknown'}
            className="flex flex-col items-start"
           >
            <div className="flex items-center w-full">
                {getEncryptionIcon()}
                <span>{getEncryptionText()}</span>
            </div>
            {isClient && !isProcessingEncryption && <span className="ml-6 text-xs text-muted-foreground">{getEncryptionStatusText()}</span>}
            {isProcessingEncryption && (
              <Progress value={encryptionProgress} className="w-[calc(100%-1.5rem)] h-1.5 mt-1 ml-6" />
            )}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
