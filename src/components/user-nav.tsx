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
import { LogOut, UserCog, CloudCog, History, CheckCircle, AlertCircle, RefreshCw } from "lucide-react";
import * as React from "react";
import { siteConfig } from '@/config/site';
import { useToast } from "@/hooks/use-toast";
import { cn } from '@/lib/utils';
import { logAuditEvent, useCurrentUserIdentity } from '@/lib/audit-logger';
import { useUser, useClerk } from '@clerk/nextjs';
import { getAllLocalDataFromStores, compareAndDiffData, applyCloudChangesToLocalStores } from '@/lib/sync-utils';
import { SyncConfirmationDialog } from '@/components/sync-confirmation-dialog';
import { Skeleton } from './ui/skeleton';
import type { LocalChange, CloudChange, AllCloudData, AllLocalData } from '@/lib/types';
import { useInventoryStore, useSettingsStore, useRequisitionStore, useFulfillmentStore, usePurchaseOrderStore } from '@/lib/store';

type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error' | 'prompting';

export function UserNav() {
  const { user } = useUser();
  const currentUser = useCurrentUserIdentity();
  const { signOut } = useClerk();
  const { toast } = useToast();
  const [isClient, setIsClient] = React.useState(false);
  const [syncStatus, setSyncStatus] = React.useState<SyncStatus>('idle');
  const [isSyncConfirmationOpen, setIsSyncConfirmationOpen] = React.useState(false);
  const [localChangesToPush, setLocalChangesToPush] = React.useState<LocalChange[]>([]);
  const [cloudChangesToApply, setCloudChangesToApply] = React.useState<CloudChange[]>([]);
  const [isInitialSync, setIsInitialSync] = React.useState(false);


  React.useEffect(() => {
    setIsClient(true);
  }, []);

  const handleSignOut = async () => {
    try {
      await signOut(() => {
        // Optional: redirect after sign out if Clerk doesn't handle it via env vars
        // router.push('/'); 
      });
      logAuditEvent({action: 'LOGOUT', details: 'User logged out successfully.', status: 'success', userContext: currentUser});
      toast({ title: "Logged Out", description: "You have been successfully logged out." });
    } catch (error) {
      console.error("Error signing out: ", error);
      toast({ title: "Logout Failed", description: "Could not sign out. Please try again.", variant: "destructive" });
    }
  };

  const performSyncOperations = async () => {
    setIsSyncConfirmationOpen(false);
    setSyncStatus('syncing');
    toast({ title: "Synchronizing Data...", description: "Pushing local changes and applying cloud updates." });

    try {
      // 1. Push local data (all if initial, changes otherwise)
      if (isInitialSync) {
        const allLocalData = getAllLocalDataFromStores();
        const pushAllResponse = await fetch('/api/sync/push-all', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(allLocalData),
        });
        if (!pushAllResponse.ok) {
          const errorData = await pushAllResponse.json().catch(() => ({}));
          throw new Error(errorData.error || `Failed to push all data: ${pushAllResponse.status}`);
        }
        logAuditEvent({action: 'DATA_SYNC_SUCCESS', details: 'Initial data push successful.', status: 'success', userContext: currentUser});
      } else if (localChangesToPush.length > 0) {
        const pushChangesResponse = await fetch('/api/sync/push-changes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(localChangesToPush),
        });
        if (!pushChangesResponse.ok) {
          const errorData = await pushChangesResponse.json().catch(() => ({}));
          throw new Error(errorData.error || `Failed to push changes: ${pushChangesResponse.status}`);
        }
        logAuditEvent({action: 'DATA_SYNC_SUCCESS', details: `${localChangesToPush.length} local changes pushed.`, status: 'success', userContext: currentUser});
      }

      // 2. Apply cloud changes to local stores
      if (cloudChangesToApply.length > 0) {
        applyCloudChangesToLocalStores(cloudChangesToApply);
        logAuditEvent({action: 'DATA_SYNC_SUCCESS', details: `${cloudChangesToApply.length} cloud changes applied locally.`, status: 'success', userContext: currentUser});
      }
      
      // 3. Fetch the latest data from cloud to ensure local state is fully up-to-date
      const finalFetchResponse = await fetch('/api/sync/fetch-all');
      if (!finalFetchResponse.ok) {
        const errorData = await finalFetchResponse.json().catch(() => ({}));
        throw new Error(errorData.error || `Failed to fetch final data: ${finalFetchResponse.status}`);
      }
      const finalCloudData: AllCloudData = await finalFetchResponse.json();
      
      // Set all stores with the latest cloud data
      useInventoryStore.getState().setItems(finalCloudData.items);
      useInventoryStore.getState().setLocations(finalCloudData.locations);
      useRequisitionStore.getState().setRequisitions(finalCloudData.requisitions);
      useFulfillmentStore.getState().setFulfillments(finalCloudData.fulfillments);
      usePurchaseOrderStore.getState().setPurchaseOrders(finalCloudData.purchaseOrders);
      useSettingsStore.getState().setSettings(finalCloudData.settings);


      setSyncStatus('synced');
      toast({ title: "Data Synced", description: "Your data has been successfully synchronized with the cloud." });
      logAuditEvent({action: 'DATA_SYNC_SUCCESS', details: 'Full data synchronization cycle completed.', status: 'success', userContext: currentUser});

    } catch (error: any) {
      console.error("Error during sync operations:", error);
      setSyncStatus('error');
      toast({ title: "Sync Failed", description: error.message || "An error occurred during synchronization.", variant: "destructive" });
      logAuditEvent({action: 'DATA_SYNC_FAILURE', details: `Sync operation failed: ${error.message}`, status: 'failure', userContext: currentUser});
    } finally {
        setLocalChangesToPush([]);
        setCloudChangesToApply([]);
        setIsInitialSync(false); 
    }
  };

  const handleDataSync = async () => {
    if (syncStatus === 'syncing') return;
    setSyncStatus('syncing');
    logAuditEvent({action: 'DATA_SYNC_START', details: 'User initiated data synchronization.', status: 'pending', userContext: currentUser});
    toast({ title: "Preparing Sync...", description: "Fetching local and cloud data for comparison." });

    try {
      // 1. Check if it's an initial sync
      const initialCheckResponse = await fetch('/api/sync/check-initial');
      if (!initialCheckResponse.ok) {
        let errorMsg = 'Failed to check initial sync status.';
        try {
          const errorData = await initialCheckResponse.json();
          if (errorData && errorData.error) {
            errorMsg += ` Server said: ${errorData.error}`;
          }
        } catch (e) {
          // Failed to parse JSON, stick with the original message
          errorMsg += ` Status: ${initialCheckResponse.status}`;
        }
        throw new Error(errorMsg);
      }
      const { isInitial } = await initialCheckResponse.json();
      setIsInitialSync(isInitial);

      // 2. Get local data
      const localData = getAllLocalDataFromStores();

      if (isInitial) {
        // For initial sync, we'll push all local data.
        // Create LocalChange objects for all local data items.
        const allLocalChanges: LocalChange[] = [];
        (Object.keys(localData) as Array<keyof AllLocalData>).forEach(collectionKey => {
            if (collectionKey === 'settings') {
                allLocalChanges.push({
                    type: 'create', // Treat as create for initial push
                    collection: 'settings',
                    id: 'main_settings', // Special ID for settings document
                    data: localData.settings,
                });
            } else {
                const items = localData[collectionKey] as Array<{ id: string, [key: string]: any }>;
                items.forEach(item => {
                    allLocalChanges.push({
                        type: 'create',
                        collection: collectionKey,
                        id: item.id,
                        data: item,
                    });
                });
            }
        });
        setLocalChangesToPush(allLocalChanges);
        setCloudChangesToApply([]); 

        setSyncStatus('prompting');
        setIsSyncConfirmationOpen(true);
        return;
      }

      // 3. Get last sync timestamp from server
      const timestampResponse = await fetch('/api/sync/timestamp');
      if (!timestampResponse.ok) {
        let errorMsg = 'Failed to fetch last sync timestamp.';
         try {
          const errorData = await timestampResponse.json();
          if (errorData && errorData.error) {
            errorMsg += ` Server said: ${errorData.error}`;
          }
        } catch (e) {
            errorMsg += ` Status: ${timestampResponse.status}`;
        }
        throw new Error(errorMsg);
      }
      const { lastSyncTimestamp: serverLastSync } = await timestampResponse.json();
      const lastSyncTime = serverLastSync ? new Date(serverLastSync) : null;
      
      // 4. Fetch all cloud data
      const cloudDataResponse = await fetch('/api/sync/fetch-all');
      if (!cloudDataResponse.ok) {
        let errorMsg = 'Failed to fetch cloud data.';
        try {
          const errorData = await cloudDataResponse.json();
          if (errorData && errorData.error) {
            errorMsg += ` Server said: ${errorData.error}`;
          }
        } catch (e) {
          errorMsg += ` Status: ${cloudDataResponse.status}`;
        }
        throw new Error(errorMsg);
      }
      const cloudData: AllCloudData = await cloudDataResponse.json();

      // 5. Compare and diff data
      const { localChangesToPush: diffLocal, cloudChangesToApplyLocally: diffCloud } = compareAndDiffData(localData, cloudData, lastSyncTime);
      setLocalChangesToPush(diffLocal);
      setCloudChangesToApply(diffCloud);

      if (diffLocal.length === 0 && diffCloud.length === 0) {
        setSyncStatus('synced');
        toast({ title: "Data Up-to-Date", description: "No changes to synchronize." });
        logAuditEvent({action: 'DATA_SYNC_SUCCESS', details: 'Data is already up-to-date.', status: 'success', userContext: currentUser});
      } else {
        setSyncStatus('prompting');
        setIsSyncConfirmationOpen(true);
      }

    } catch (error: any) {
      console.error("Error preparing sync:", error);
      setSyncStatus('error');
      toast({ title: "Sync Preparation Failed", description: error.message || "Could not prepare data for sync.", variant: "destructive" });
      logAuditEvent({action: 'DATA_SYNC_FAILURE', details: `Sync preparation failed: ${error.message}`, status: 'failure', userContext: currentUser});
    }
  };


  const getSyncIcon = () => {
    if (!isClient) return <CloudCog className="mr-2 h-4 w-4" />; 
    switch (syncStatus) {
      case 'syncing':
        return <RefreshCw className="mr-2 h-4 w-4 animate-spin" />;
      case 'synced':
        return <CheckCircle className="mr-2 h-4 w-4 text-primary" />;
      case 'error':
        return <AlertCircle className="mr-2 h-4 w-4 text-destructive" />;
      case 'prompting':
        return <CloudCog className="mr-2 h-4 w-4 text-yellow-500" />; 
      case 'idle':
      default:
        return <CloudCog className="mr-2 h-4 w-4" />;
    }
  };

  const getSyncText = () => {
    if (!isClient) return "Loading sync...";
    switch (syncStatus) {
      case 'syncing':
        return "Syncing...";
      case 'synced':
        return "Data Synced";
      case 'error':
        return "Sync Error";
      case 'prompting':
        return "Confirm Sync";
      case 'idle':
      default:
        return "Data Sync";
    }
  };

  if (!user && isClient) { 
    return (
      <Button asChild variant="outline">
        <Link href="/sign-in">Login</Link>
      </Button>
    );
  }
  if (!isClient && !user) { 
    return <Skeleton className="h-8 w-20 rounded-md" />; 
  }


  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className={cn("relative h-8 w-8 rounded-full", syncStatus === 'synced' && "bg-primary/10 hover:bg-primary/20")}>
            <Avatar className="h-8 w-8">
              <AvatarImage src={user?.imageUrl} alt={user?.fullName || user?.primaryEmailAddress?.emailAddress} data-ai-hint="user avatar" />
              <AvatarFallback>{(user?.fullName || user?.primaryEmailAddress?.emailAddress || 'U').charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56" align="end" forceMount>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none">{user?.fullName || "User"}</p>
              <p className="text-xs leading-none text-muted-foreground">
                {user?.primaryEmailAddress?.emailAddress}
              </p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
             {siteConfig.userNav.filter(item => item.action !== 'sync' && item.action !== 'logout').map((item) => (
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
           <DropdownMenuItem onSelect={handleDataSync} disabled={syncStatus === 'syncing'}>
            {getSyncIcon()}
            <span>{getSyncText()}</span>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={handleSignOut}>
            <LogOut className="mr-2 h-4 w-4" />
            <span>Log out</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <SyncConfirmationDialog
        isOpen={isSyncConfirmationOpen}
        onOpenChange={setIsSyncConfirmationOpen}
        onConfirm={performSyncOperations}
        localChangesCount={localChangesToPush.length} 
        cloudChangesCount={cloudChangesToApply.length} 
      />
    </>
  );
}
