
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
import { useEffect, useState } from "react";
import { siteConfig } from '@/config/site';
import { useToast } from "@/hooks/use-toast";
import { cn } from '@/lib/utils';
import { logAuditEvent } from '@/lib/audit-logger';
import {
  checkIfInitialSyncAction,
  pushAllLocalDataToCloudAction,
  fetchAllCloudDataAction,
  pushLocalChangesToCloudAction,
  getLastSyncTimestampAction,
} from '@/app/actions/syncActions';
import { getAllLocalDataFromStores, compareAndDiffData, applyCloudChangesToLocalStores } from '@/lib/sync-utils';
import { SyncConfirmationDialog } from '@/components/sync-confirmation-dialog';
import type { LocalChange, CloudChange } from '@/lib/types';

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
  const [isClient, setIsClient] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [isSyncConfirmationOpen, setIsSyncConfirmationOpen] = useState(false);
  const [localChangesToPush, setLocalChangesToPush] = useState<LocalChange[]>([]);
  const [cloudChangesToApply, setCloudChangesToApply] = useState<CloudChange[]>([]);


  useEffect(() => {
    setIsClient(true);
    // Optionally, check initial sync status on load if desired
    // e.g., fetchLastSyncTimestampAction().then(ts => if (!ts) setSyncStatus('needs_initial_sync_prompt_or_similar'))
  }, []);

  const handleSignOut = () => {
    logAuditEvent('LOGOUT', 'User logged out successfully.', 'success', user.name);
    toast({ title: "Logged Out", description: "You have been successfully logged out." });
    // Add actual sign out logic here (e.g., redirect, clear session)
  };

  const performSyncOperations = async () => {
    setIsSyncConfirmationOpen(false); // Close dialog before processing
    setSyncStatus('syncing');
    toast({ title: "Synchronizing Data...", description: "Applying changes..." });
    try {
      if (cloudChangesToApply.length > 0) {
        applyCloudChangesToLocalStores(cloudChangesToApply);
      }
      if (localChangesToPush.length > 0) {
        await pushLocalChangesToCloudAction(localChangesToPush);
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
      const isInitial = await checkIfInitialSyncAction();
      const lastSyncTs = await getLastSyncTimestampAction();

      if (isInitial) {
        toast({ title: "Initial Sync Required", description: "Pushing all local data to the cloud for the first time." });
        const localData = getAllLocalDataFromStores();
        await pushAllLocalDataToCloudAction(localData);
        // Ideally, the server action would return the synced data (with cloud timestamps)
        // to update local stores, or we'd re-fetch. For now, just mark as synced.
        setSyncStatus('synced');
        logAuditEvent('DATA_SYNC_SUCCESS', 'Initial data push to cloud successful.', 'success', user.name);
        toast({ title: "Initial Sync Complete", description: "All local data has been pushed to the cloud." });
      } else {
        const cloudData = await fetchAllCloudDataAction();
        const localData = getAllLocalDataFromStores();
        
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
    if (!isClient) return <RefreshCw className="mr-2 h-4 w-4 animate-spin" />;
    switch (syncStatus) {
      case 'syncing':
        return <RefreshCw className="mr-2 h-4 w-4 animate-spin" />;
      case 'synced':
        return <CheckCircle className="mr-2 h-4 w-4 text-accent" />; // Use accent for synced
      case 'error':
        return <AlertCircle className="mr-2 h-4 w-4 text-destructive" />;
      case 'prompting':
        return <CloudCog className="mr-2 h-4 w-4 text-blue-500" />; // Indicate waiting for user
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
          <Button 
            variant="ghost" 
            className={cn(
              "relative h-9 w-9 rounded-full",
              isClient && syncStatus === 'synced' && "ring-2 ring-accent focus-visible:ring-accent"
            )}
          >
            <Avatar className="h-9 w-9">
              <AvatarImage src={user.avatar} alt={user.name} data-ai-hint="person avatar" />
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
            {siteConfig.userNav.map((item) => {
              if (item.href) {
                return (
                  <DropdownMenuItem key={item.title} asChild>
                    <Link href={item.href} className="flex items-center w-full">
                      {item.icon && <item.icon className="mr-2 h-4 w-4" />}
                      <span>{item.title}</span>
                    </Link>
                  </DropdownMenuItem>
                );
              }
              if (item.action === "logout") {
                return (
                  <DropdownMenuItem key={item.title} onClick={handleSignOut}>
                    <LogOut className="mr-2 h-4 w-4" /> 
                    <span>{item.title}</span>
                  </DropdownMenuItem>
                );
              }
              if (item.action === "sync") {
                return (
                  <DropdownMenuItem key={item.title} onClick={handleDataSync} disabled={syncStatus === 'syncing' || syncStatus === 'prompting'}>
                    {getSyncIcon()}
                    <span>{getSyncText()}</span>
                  </DropdownMenuItem>
                );
              }
              return null;
            })}
          </DropdownMenuGroup>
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
