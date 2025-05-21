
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
import { Settings, RefreshCw, LogOut, Shield, Lock, Unlock } from "lucide-react";
import * as React from "react";
import { siteConfig } from '@/config/site';
import { useToast } from "@/hooks/use-toast";
import { cn, backupAllStoreData } from '@/lib/utils';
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
import { getEncryptionStatus, encryptAllStoreData, decryptAllStoreData, type EncryptionStatus as LocalStorageEncryptionStatus, type ProgressCallback } from '@/lib/localStorageEncryptionService';


export function UserNav() {
  const { toast } = useToast();
  const [isClient, setIsClient] = React.useState(false);
  const [isRefreshingData, setIsRefreshingData] = React.useState(false);
  const [encryptionStatus, setEncryptionStatus] = React.useState<LocalStorageEncryptionStatus>('unknown');
  const [isProcessingEncryption, setIsProcessingEncryption] = React.useState(false);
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


  const handleRefreshAllData = async () => {
    if (isRefreshingData || isInventoryImportProcessing || anyStoreLoading || isProcessingEncryption) return;

    backupAllStoreData();
    toast({ title: "Local Data Backed Up", description: "Current local storage data has been saved to a file." });

    setIsRefreshingData(true);
    toast({ title: "Refreshing Data", description: "Reloading data from local storage..." });

    // For localStorage based stores, "refreshing" means re-triggering the initial load
    // which is handled by the persist middleware. We can call the fetch actions to ensure
    // they run their internal logic (like setting isLoading and lastUpdated).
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
      toast({ title: "Data Reloaded", description: "All data has been reloaded from local storage." });
    } catch (error: any) {
      console.error("Failed to reload data:", error);
      toast({ title: "Reload Failed", description: error.message || "Could not reload all data.", variant: "destructive" });
    } finally {
      setIsRefreshingData(false);
    }
  };

  const handleToggleEncryption = async () => {
    if (typeof window === 'undefined' || isProcessingEncryption) return;
    setIsProcessingEncryption(true);
    setEncryptionProgress(0);
    const currentStatus = getEncryptionStatus();
    let result: { success: boolean; message: string };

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
        toast({ title: "Storage Encryption", description: `${result.message}. App will reload.` });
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
        }, (result && result.success) ? 2500 : 500);
    }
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
           <DropdownMenuItem
            onSelect={(e) => { e.preventDefault(); handleToggleEncryption(); }}
            disabled={isProcessingEncryption || !isClient }
          >
            {encryptionStatus === 'encrypted' ? <Unlock className="mr-2 h-4 w-4" /> : <Lock className="mr-2 h-4 w-4" />}
            <span>
              {isProcessingEncryption ? (encryptionStatus === 'encrypted' ? 'Decrypting...' : 'Encrypting...') : (encryptionStatus === 'encrypted' ? 'Decrypt Storage' : 'Encrypt Storage')}
            </span>
             {encryptionStatus !== 'unknown' && <span className="ml-auto text-xs text-muted-foreground">Status: {encryptionStatus.charAt(0).toUpperCase() + encryptionStatus.slice(1)}</span>}
          </DropdownMenuItem>
          {isProcessingEncryption && (
            <div className="px-2 py-1">
              <Progress value={encryptionProgress} className="h-2" />
              <p className="text-xs text-muted-foreground text-center mt-1">{encryptionProgress}%</p>
            </div>
          )}
          <DropdownMenuItem
            onSelect={(e) => { e.preventDefault(); handleRefreshAllData(); }}
            disabled={isRefreshingData || isInventoryImportProcessing || !isClient || anyStoreLoading || isProcessingEncryption}
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshingData ? 'animate-spin' : ''}`} />
            <span>{isRefreshingData ? "Refreshing..." : "Refresh Data"}</span>
          </DropdownMenuItem>
           <DropdownMenuSeparator />
           <DropdownMenuItem onSelect={() => {
             toast({ title: "Signed Out", description: "You have been signed out."});
             if (typeof window !== 'undefined') {
                localStorage.clear(); // Clears all localStorage for the domain
                window.location.href = '/'; // Redirect to home, which should go to sign-in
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
