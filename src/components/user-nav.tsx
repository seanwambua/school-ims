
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
import { useInventoryStore, useSettingsStore, useRequisitionStore, useFulfillmentStore, usePurchaseOrderStore, useAuditLogStore, useUIDialogStore } from '@/lib/store';
import { useUser, SignOutButton } from '@clerk/nextjs';

export function UserNav() {
  const { toast } = useToast();
  const { user, isLoaded, isSignedIn } = useUser();

  const [isClient, setIsClient] = React.useState(false);
  const [encryptionStatus, setEncryptionStatus] = React.useState<LocalStorageEncryptionStatus>('unknown');
  const [isProcessingEncryption, setIsProcessingEncryption] = React.useState(false);
  const [isRefreshingData, setIsRefreshingData] = React.useState(false);
  const [encryptionProgress, setEncryptionProgress] = React.useState(0);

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
    if (isProcessingEncryption || isRefreshingData || isInventoryImportProcessing) return;
    setIsRefreshingData(true);
    toast({ title: "Refreshing Data", description: "Fetching latest data from the server..." });

    try {
      // Store current inventory items before fetch for rudimentary conflict check
      // const localInventoryBeforeFetch = useInventoryStore.getState().items;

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

      // Rudimentary conflict check example (can be expanded)
      // const cloudInventory = useInventoryStore.getState().items;
      // if (localInventoryBeforeFetch.length > 0 && cloudInventory.length > 0) {
      //   const firstLocalItem = localInventoryBeforeFetch[0];
      //   const firstCloudItem = cloudInventory.find(item => item.id === firstLocalItem.id);
      //   if (firstCloudItem && firstLocalItem.quantity !== firstCloudItem.quantity) {
      //     const userConfirmed = window.confirm(
      //       `Data for item '${getDisplayValue(firstCloudItem.name)}' differs. Cloud has quantity: ${firstCloudItem.quantity}, Local had: ${firstLocalItem.quantity}. Overwrite local with cloud version?`
      //     );
      //     if (userConfirmed) {
      //       console.log("User chose to use cloud data. Store is already updated by fetch.");
      //     } else {
      //       console.log("User chose to keep local data (Note: Store currently reflects cloud data due to fetch implementation). Further logic needed to truly revert or push local.");
      //       // TODO: Implement actual revert or push local to server logic if needed
      //     }
      //   }
      // }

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

  if (!isLoaded) { 
    return <Skeleton className="h-8 w-8 rounded-full" />; 
  }

  if (!isSignedIn) {
    return (
      <Button asChild>
        <Link href="/sign-in">Sign In</Link>
      </Button>
    );
  }
  
  const anyStoreLoading = 
    isInventoryStoreLoading || 
    isSettingsStoreLoading ||
    isRequisitionStoreLoading ||
    isFulfillmentStoreLoading ||
    isPurchaseOrderStoreLoading ||
    isAuditLogStoreLoading;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className={cn("relative h-8 w-8 rounded-full", encryptionStatus === 'encrypted' && "ring-2 ring-primary/50")}>
            <Avatar className="h-8 w-8">
              <AvatarImage src={user?.imageUrl} alt={user?.fullName || "User Avatar"} />
              <AvatarFallback>{user?.fullName?.charAt(0) || 'U'}</AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-64" align="end" forceMount>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none">{user?.fullName || "User"}</p>
              <p className="text-xs leading-none text-muted-foreground">
                {user?.primaryEmailAddress?.emailAddress || "No email"}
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
            disabled={isRefreshingData || isProcessingEncryption || !isClient || isInventoryImportProcessing || anyStoreLoading}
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
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <SignOutButton redirectUrl="/sign-in">
                {/* Clerk's SignOutButton internally handles the click and navigation.
                    If we need to reset stores *before* Clerk navigates, we'd need a more custom approach.
                    For now, we rely on the page reload after sign-out to clear client-side Zustand state.
                */}
                <Button variant="ghost" className="w-full justify-start px-2 py-1.5 h-auto text-sm">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                </Button>
            </SignOutButton>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
