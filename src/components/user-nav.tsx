
"use client";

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
import { logAuditEvent } from '@/lib/audit-logger';
import { getAllLocalDataFromStores, compareAndDiffData, applyCloudChangesToLocalStores } from '@/lib/sync-utils';
import { SyncConfirmationDialog } from '@/components/sync-confirmation-dialog';
import type { LocalChange, CloudChange, AllCloudData, AllLocalData } from '@/lib/types';
import { useInventoryStore, useSettingsStore, useRequisitionStore, useFulfillmentStore, usePurchaseOrderStore } from '@/lib/store';

// Placeholder function for user data - replace with actual auth logic
const getUser = () => {
  return {
    name: "Admin User",
    email: "admin@school.org",
    avatar: "https://picsum.photos/seed/useravatar/100/100",
  };
};

type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error' | 'prompting';

export function UserNav() {
  const user = getUser();
  const { toast } = useToast();
  const [isClient, setIsClient] = React.useState(false);
  const [syncStatus, setSyncStatus] = React.useState<SyncStatus>('idle');
  const [isSyncConfirmationOpen, setIsSyncConfirmationOpen] = React.useState(false);
  const [localChangesToPush, setLocalChangesToPush] = React.useState<LocalChange[]>([]);
  const [cloudChangesToApply, setCloudChangesToApply] = React.useState<CloudChange[]>([]);


  React.useEffect(() => {
    setIsClient(true);
  }, []);

  const handleSignOut = () => {
    logAuditEvent('LOGOUT', 'User logged out successfully.', 'success', user.name);
    toast({ title: "Logged Out", description: "You have been successfully logged out." });
    // Add actual sign-out logic here (e.g., clearing session, redirecting)
  };

  const performSyncOperations = async () => {
    setIsSyncConfirmationOpen(false); 
    setSyncStatus('syncing');
    toast({ title: "Synchronizing Data...", description: "Applying changes..." });
    try {
      if (cloudChangesToApply.length > 0) {
        applyCloudChangesToLocalStores(cloudChangesToApply);
      }
      if (localChangesToPush.length > 0) {
        const response = await fetch('/api/sync/push-changes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(localChangesToPush),
        });
        if (!response.ok) {
            let errorMsg = `Failed to push changes to cloud. Status: ${response.status}`;
            try {
                const errorData = await response.json();
                errorMsg = errorData.error || errorMsg;
            } catch (e) { /* ignore if parsing fails */ }
            throw new Error(errorMsg);
        }
      }
      setLocalChangesToPush([]);
      setCloudChangesToApply([]);
      setSyncStatus('synced');
      logAuditEvent('DATA_SYNC_SUCCESS', 'Data synchronized successfully.', 'success', user.name);
      toast({ title: "Data Synced", description: "Your data has been successfully synchronized." });
    } catch (error: any) {
      setSyncStatus('error');
      logAuditEvent('DATA_SYNC_FAILURE', `Data synchronization failed: ${error.message}`, 'failure', user.name);
      toast({ title: "Sync Failed", description: `Could not synchronize data: ${error.message || 'Unknown error'}`, variant: "destructive" });
    }
  };

  const handleDataSync = async () => {
    setSyncStatus('syncing');
    logAuditEvent('DATA_SYNC_START', 'User initiated data synchronization.', 'pending', user.name);
    toast({ title: "Preparing Sync...", description: "Checking sync status and fetching data." });

    try {
      const initialCheckResponse = await fetch('/api/sync/check-initial');
      if (!initialCheckResponse.ok) {
        let errorMsg = `Failed to check initial sync status. Status: ${initialCheckResponse.status}`;
        try { const errorData = await initialCheckResponse.json(); errorMsg = errorData.error || errorMsg; } catch (e) {}
        throw new Error(errorMsg);
      }
      const { isInitial } = await initialCheckResponse.json();

      const timestampResponse = await fetch('/api/sync/timestamp');
       if (!timestampResponse.ok) {
        let errorMsg = `Failed to fetch last sync timestamp. Status: ${timestampResponse.status}`;
        try { const errorData = await timestampResponse.json(); errorMsg = errorData.error || errorMsg; } catch (e) {}
        throw new Error(errorMsg);
      }
      const { lastSyncTimestamp: lastSyncTsStr } = await timestampResponse.json();
      const lastSyncTs = lastSyncTsStr ? new Date(lastSyncTsStr) : null;


      if (isInitial) {
        toast({ title: "Initial Sync: Pushing Data...", description: "Pushing all local data to the cloud." });
        const localData = getAllLocalDataFromStores();
        const pushAllResponse = await fetch('/api/sync/push-all', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(localData), // Local data dates are already Date objects, JSON.stringify handles conversion
        });
        if (!pushAllResponse.ok) {
            let errorMsg = `Failed to push all local data to cloud. Status: ${pushAllResponse.status}`;
            try { const errorData = await pushAllResponse.json(); errorMsg = errorData.error || errorMsg; } catch (e) {}
            throw new Error(errorMsg);
        }
        logAuditEvent('DATA_SYNC_PUSH_ALL_SUCCESS', 'Initial local data pushed to cloud.', 'success', user.name);
        toast({ title: "Initial Sync: Push Complete", description: "Fetching latest data from cloud..." });

        const fetchAllResponse = await fetch('/api/sync/fetch-all');
        if (!fetchAllResponse.ok) {
            let errorMsg = `Failed to fetch all data from cloud. Status: ${fetchAllResponse.status}`;
            try { const errorData = await fetchAllResponse.json(); errorMsg = errorData.error || errorMsg; } catch (e) {}
            throw new Error(errorMsg);
        }
        const cloudDataFromAPI: AllCloudData = await fetchAllResponse.json(); // Dates are ISO strings

        // Convert dates from API (ISO strings) to Date objects before setting in stores
        const itemsWithDates = cloudDataFromAPI.items.map(item => ({ ...item, lastUpdated: new Date(item.lastUpdated) }));
        const locationsWithDates = cloudDataFromAPI.locations.map(loc => ({ ...loc, lastUpdated: new Date(loc.lastUpdated) }));
        const requisitionsWithDates = cloudDataFromAPI.requisitions.map(req => ({
            ...req,
            dateRequested: new Date(req.dateRequested),
            dateApproved: req.dateApproved ? new Date(req.dateApproved) : undefined,
            dateIssued: req.dateIssued ? new Date(req.dateIssued) : undefined,
            lastUpdated: new Date(req.lastUpdated),
        }));
        const fulfillmentsWithDates = cloudDataFromAPI.fulfillments.map(ful => ({
            ...ful,
            dateIssued: new Date(ful.dateIssued),
            lastUpdated: new Date(ful.lastUpdated),
        }));
        const purchaseOrdersWithDates = cloudDataFromAPI.purchaseOrders.map(po => ({
            ...po,
            dateGenerated: new Date(po.dateGenerated),
            dateApproved: po.dateApproved ? new Date(po.dateApproved) : undefined,
            dateOrdered: po.dateOrdered ? new Date(po.dateOrdered) : undefined,
            dateReceived: po.dateReceived ? new Date(po.dateReceived) : undefined,
            dateCancelled: po.dateCancelled ? new Date(po.dateCancelled) : undefined,
            lastUpdated: new Date(po.lastUpdated),
        }));
        
        // Ensure settings objects' dates are also converted
        const settingsData = {
            categories: cloudDataFromAPI.settings.categories,
            units: cloudDataFromAPI.settings.units,
            suppliers: cloudDataFromAPI.settings.suppliers,
            staffMembers: cloudDataFromAPI.settings.staffMembers.map(sm => ({ ...sm, lastUpdated: new Date(sm.lastUpdated) })),
            grades: cloudDataFromAPI.settings.grades.map(g => ({ ...g, lastUpdated: new Date(g.lastUpdated) })),
            settingsLastUpdated: new Date(cloudDataFromAPI.settings.lastUpdated) // Renamed for store setter
        };
        
        useInventoryStore.getState().setItems(itemsWithDates);
        useInventoryStore.getState().setLocations(locationsWithDates);
        useRequisitionStore.getState().setRequisitions(requisitionsWithDates);
        useFulfillmentStore.getState().setFulfillments(fulfillmentsWithDates);
        usePurchaseOrderStore.getState().setPurchaseOrders(purchaseOrdersWithDates);
        useSettingsStore.getState().setSettings(settingsData);

        setSyncStatus('synced');
        logAuditEvent('DATA_SYNC_SUCCESS', 'Initial sync (push local then pull cloud) complete.', 'success', user.name);
        toast({ title: "Initial Sync Complete", description: "All data synchronized with the cloud." });
      } else {
        const fetchAllResponse = await fetch('/api/sync/fetch-all');
        if (!fetchAllResponse.ok) {
            let errorMsg = `Failed to fetch all cloud data. Status: ${fetchAllResponse.status}`;
            try { const errorData = await fetchAllResponse.json(); errorMsg = errorData.error || errorMsg; } catch (e) {}
            throw new Error(errorMsg);
        }
        const cloudData: AllCloudData = await fetchAllResponse.json(); // Dates from API are ISO strings
        
        const localData: AllLocalData = getAllLocalDataFromStores(); // Dates here are Date objects
        
        // compareAndDiffData needs to handle that cloudData dates are strings, localData dates are Date objects
        // Or, convert cloudData dates before passing to compareAndDiffData
        const cloudDataWithDates: AllCloudData = {
            items: cloudData.items.map(item => ({ ...item, lastUpdated: new Date(item.lastUpdated) })),
            locations: cloudData.locations.map(loc => ({ ...loc, lastUpdated: new Date(loc.lastUpdated) })),
            requisitions: cloudData.requisitions.map(req => ({
                ...req,
                dateRequested: new Date(req.dateRequested),
                dateApproved: req.dateApproved ? new Date(req.dateApproved) : undefined,
                dateIssued: req.dateIssued ? new Date(req.dateIssued) : undefined,
                lastUpdated: new Date(req.lastUpdated),
            })),
            fulfillments: cloudData.fulfillments.map(ful => ({
                ...ful,
                dateIssued: new Date(ful.dateIssued),
                lastUpdated: new Date(ful.lastUpdated),
            })),
            purchaseOrders: cloudData.purchaseOrders.map(po => ({
                ...po,
                dateGenerated: new Date(po.dateGenerated),
                dateApproved: po.dateApproved ? new Date(po.dateApproved) : undefined,
                dateOrdered: po.dateOrdered ? new Date(po.dateOrdered) : undefined,
                dateReceived: po.dateReceived ? new Date(po.dateReceived) : undefined,
                dateCancelled: po.dateCancelled ? new Date(po.dateCancelled) : undefined,
                lastUpdated: new Date(po.lastUpdated),
            })),
            settings: {
                ...cloudData.settings,
                staffMembers: cloudData.settings.staffMembers.map(sm => ({ ...sm, lastUpdated: new Date(sm.lastUpdated) })),
                grades: cloudData.settings.grades.map(g => ({ ...g, lastUpdated: new Date(g.lastUpdated) })),
                lastUpdated: new Date(cloudData.settings.lastUpdated),
            }
        };

        const { localChangesToPush: pushChanges, cloudChangesToApplyLocally: pullChanges } = compareAndDiffData(localData, cloudDataWithDates, lastSyncTs);
        
        setLocalChangesToPush(pushChanges);
        setCloudChangesToApply(pullChanges);

        if (pushChanges.length === 0 && pullChanges.length === 0) {
          setSyncStatus('synced');
          toast({ title: "Data Up-to-Date", description: "No changes to synchronize." });
        } else {
          setSyncStatus('prompting');
          setIsSyncConfirmationOpen(true);
        }
      }
    } catch (error: any) {
      setSyncStatus('error');
      logAuditEvent('DATA_SYNC_FAILURE', `Data synchronization failed: ${error.message}`, 'failure', user.name);
      toast({ title: "Sync Failed", description: `Could not synchronize data: ${error.message || 'Unknown error'}`, variant: "destructive" });
    }
  };


  const getSyncIcon = () => {
    if (!isClient) return <CloudCog className="mr-2 h-4 w-4" />; 
    switch (syncStatus) {
      case 'syncing':
        return <RefreshCw className="mr-2 h-4 w-4 animate-spin" />;
      case 'synced':
        return <CheckCircle className="mr-2 h-4 w-4 text-primary" />; // Changed from text-green-500 to text-primary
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

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="relative h-8 w-8 rounded-full">
            <Avatar className="h-8 w-8">
              <AvatarImage src={user.avatar} alt={user.name} data-ai-hint="user avatar" />
              <AvatarFallback>{user.name.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56" align="end" forceMount>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none">{user.name}</p>
              <p className="text-xs leading-none text-muted-foreground">
                {user.email}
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

