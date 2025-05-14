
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
// import { getAllLocalDataFromStores, compareAndDiffData, applyCloudChangesToLocalStores } from '@/lib/sync-utils'; // Sync utils removed
// import { SyncConfirmationDialog } from '@/components/sync-confirmation-dialog'; // Sync dialog removed
import { Skeleton } from './ui/skeleton';
// import type { LocalChange, CloudChange, AllCloudData, AllLocalData } from '@/lib/types'; // Sync types removed
// import { useInventoryStore, useSettingsStore, useRequisitionStore, useFulfillmentStore, usePurchaseOrderStore } from '@/lib/store'; // Stores no longer directly used for sync trigger

type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error' | 'prompting' | 'disabled';

export function UserNav() {
  const { user } = useUser();
  const currentUser = useCurrentUserIdentity();
  const { signOut } = useClerk();
  const { toast } = useToast();
  const [isClient, setIsClient] = React.useState(false);
  const [syncStatus, setSyncStatus] = React.useState<SyncStatus>('disabled'); // Default to disabled
  // const [isSyncConfirmationOpen, setIsSyncConfirmationOpen] = React.useState(false); // Sync dialog state removed
  // const [localChangesToPush, setLocalChangesToPush] = React.useState<LocalChange[]>([]); // Sync changes state removed
  // const [cloudChangesToApply, setCloudChangesToApply] = React.useState<CloudChange[]>([]); // Sync changes state removed
  // const [isInitialSync, setIsInitialSync] = React.useState(false); // Sync initial state removed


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

  const handleDataSync = async () => {
    // Data sync is disabled as MongoDB backend is removed.
    toast({ title: "Data Sync Disabled", description: "Cloud synchronization is currently unavailable.", variant: "default" });
    logAuditEvent({action: 'DATA_SYNC_START', details: 'User attempted data synchronization (currently disabled).', status: 'info', userContext: currentUser});
    setSyncStatus('disabled'); // Keep status as disabled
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
      case 'disabled':
         return <CloudCog className="mr-2 h-4 w-4 opacity-50" />;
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
      case 'disabled':
        return "Sync Disabled";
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
           <DropdownMenuItem onSelect={handleDataSync} disabled={syncStatus === 'syncing' || syncStatus === 'disabled'}>
            {getSyncIcon()}
            <span>{getSyncText()}</span>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={handleSignOut}>
            <LogOut className="mr-2 h-4 w-4" />
            <span>Log out</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {/* SyncConfirmationDialog removed as sync functionality is disabled */}
      {/* <SyncConfirmationDialog
        isOpen={isSyncConfirmationOpen}
        onOpenChange={setIsSyncConfirmationOpen}
        onConfirm={performSyncOperations}
        localChangesCount={localChangesToPush.length} 
        cloudChangesCount={cloudChangesToApply.length} 
      /> */}
    </>
  );
}
