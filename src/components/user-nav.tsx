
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
import { logAuditEvent, useCurrentUserIdentity } from '@/lib/audit-logger';
import { useUser, useClerk } from '@clerk/nextjs';
// import { getAllLocalDataFromStores, compareAndDiffData, applyCloudChangesToLocalStores } from '@/lib/sync-utils';
import { SyncConfirmationDialog } from '@/components/sync-confirmation-dialog';
import { Skeleton } from './ui/skeleton';
// import type { LocalChange, CloudChange, AllCloudData, AllLocalData } from '@/lib/types';
// import { useInventoryStore, useSettingsStore, useRequisitionStore, useFulfillmentStore, usePurchaseOrderStore } from '@/lib/store';

type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error' | 'prompting';

export function UserNav() {
  const { user } = useUser();
  const currentUser = useCurrentUserIdentity();
  const { signOut } = useClerk();
  const { toast } = useToast();
  const [isClient, setIsClient] = React.useState(false);
  const [syncStatus, setSyncStatus] = React.useState<SyncStatus>('idle');
  const [isSyncConfirmationOpen, setIsSyncConfirmationOpen] = React.useState(false);
  // const [localChangesToPush, setLocalChangesToPush] = React.useState<LocalChange[]>([]);
  // const [cloudChangesToApply, setCloudChangesToApply] = React.useState<CloudChange[]>([]);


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
    toast({ title: "Synchronizing Data...", description: "This is a placeholder. Full sync logic needs implementation." });
    // Placeholder: Simulate sync
    await new Promise(resolve => setTimeout(resolve, 2000));
    // Actual sync logic would go here:
    // 1. Apply cloudChangesToApply to local Zustand stores
    // 2. Push localChangesToPush to backend API
    // 3. Update last sync timestamp
    setSyncStatus('synced');
    logAuditEvent({action: 'DATA_SYNC_SUCCESS', details: 'Data synchronized successfully (placeholder).', status: 'success', userContext: currentUser});
    toast({ title: "Data Synced", description: "Your data has been successfully synchronized (placeholder)." });
  };

  const handleDataSync = async () => {
    setSyncStatus('syncing');
    logAuditEvent({action: 'DATA_SYNC_START', details: 'User initiated data synchronization.', status: 'pending', userContext: currentUser});
    toast({ title: "Preparing Sync...", description: "Checking sync status (placeholder)." });

    // This logic will need significant changes with MongoDB as the primary source of truth.
    // For now, it's a simplified placeholder.
    await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API calls
    
    // setLocalChangesToPush([{ type: 'update', collection: 'items', id: 'mock', data: {} }]); // Mock changes
    // setCloudChangesToApply([{ type: 'update', collection: 'items', id: 'mockCloud', data: {} }]); // Mock changes

    // if (localChangesToPush.length === 0 && cloudChangesToApply.length === 0) {
    //   setSyncStatus('synced');
    //   toast({ title: "Data Up-to-Date", description: "No changes to synchronize." });
    // } else {
    //   setSyncStatus('prompting');
    //   setIsSyncConfirmationOpen(true);
    // }
    setSyncStatus('synced');
    toast({ title: "Data Sync (Placeholder)", description: "Full sync functionality with MongoDB backend is pending."});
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

  if (!user && isClient) { // Only render login button if client has mounted and user is confirmed not loaded
    return (
      <Button asChild variant="outline">
        <Link href="/sign-in">Login</Link>
      </Button>
    );
  }
  if (!isClient && !user) { // SSR or before client mount, show nothing or a placeholder
    return <Skeleton className="h-8 w-20 rounded-md" />; 
  }


  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="relative h-8 w-8 rounded-full">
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
        localChangesCount={0} // Placeholder
        cloudChangesCount={0} // Placeholder
      />
    </>
  );
}

