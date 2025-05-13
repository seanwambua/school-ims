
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
        if (!response.ok) throw new Error('Failed to push changes to cloud.');
      }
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
      if (!initialCheckResponse.ok) throw new Error('Failed to check initial sync status.');
      const { isInitial } = await initialCheckResponse.json();

      const timestampResponse = await fetch('/api/sync/timestamp');
      if (!timestampResponse.ok) throw new Error('Failed to fetch last sync timestamp.');
      const { lastSyncTimestamp: lastSyncTsStr } = await timestampResponse.json();
      const lastSyncTs = lastSyncTsStr ? new Date(lastSyncTsStr) : null;


      if (isInitial) {
        toast({ title: "Initial Sync Required", description: "Pushing all local data to the cloud for the first time." });
        const localData = getAllLocalDataFromStores();
        const pushAllResponse = await fetch('/api/sync/push-all', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(localData),
        });
        if (!pushAllResponse.ok) throw new Error('Failed to push all local data to cloud.');
        
        setSyncStatus('synced');
        logAuditEvent('DATA_SYNC_SUCCESS', 'Initial data push to cloud successful.', 'success', user.name);
        toast({ title: "Initial Sync Complete", description: "All local data has been pushed to the cloud." });
      } else {
        const fetchAllResponse = await fetch('/api/sync/fetch-all');
        if (!fetchAllResponse.ok) throw new Error('Failed to fetch all cloud data.');
        const cloudData: AllCloudData = await fetchAllResponse.json();
        
        const localData: AllLocalData = getAllLocalDataFromStores();
        
        const { localChangesToPush: pushChanges, cloudChangesToApplyLocally: pullChanges } = compareAndDiffData(localData, cloudData, lastSyncTs);
        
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
    if (!isClient) return <CloudCog className="mr-2 h-4 w-4" />; // Default icon for SSR
    switch (syncStatus) {
      case 'syncing':
        return <RefreshCw className="mr-2 h-4 w-4 animate-spin" />;
      case 'synced':
        return <CheckCircle className="mr-2 h-4 w-4 text-green-500" />;
      case 'error':
        return <AlertCircle className="mr-2 h-4 w-4 text-destructive" />;
      case 'prompting':
        return <CloudCog className="mr-2 h-4 w-4 text-yellow-500" />; // Indicate action needed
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

