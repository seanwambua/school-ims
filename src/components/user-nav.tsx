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

// Placeholder function for user data - replace with actual auth logic
const getUser = () => {
  return {
    name: "Admin User",
    email: "admin@school.org",
    avatar: "https://picsum.photos/seed/useravatar/100/100",
  };
};

type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

export function UserNav() {
  const user = getUser();
  const { toast } = useToast();
  const [isClient, setIsClient] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');

  useEffect(() => {
    setIsClient(true);
    // Potentially fetch initial sync status here
  }, []);

  const handleSignOut = () => {
    logAuditEvent('LOGOUT', 'User logged out successfully.', 'success', user.name);
    toast({ title: "Logged Out", description: "You have been successfully logged out." });
    // Add actual sign out logic here (e.g., redirect, clear session)
  };

  const handleDataSync = async () => {
    setSyncStatus('syncing');
    logAuditEvent('DATA_SYNC_START', 'User initiated data synchronization.', 'pending', user.name);
    toast({ title: "Syncing Data...", description: "Please wait while your data is being synchronized with the cloud." });

    // Simulate API call for data sync
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Simulate success/failure
    const isSuccess = Math.random() > 0.2; // 80% success rate for demo

    if (isSuccess) {
      setSyncStatus('synced');
      logAuditEvent('DATA_SYNC_SUCCESS', 'Data synchronized successfully.', 'success', user.name);
      toast({ title: "Data Synced", description: "Your data has been successfully synchronized.", variant: "default" });
    } else {
      setSyncStatus('error');
      logAuditEvent('DATA_SYNC_FAILURE', 'Data synchronization failed.', 'failure', user.name);
      toast({ title: "Sync Failed", description: "Could not synchronize data. Please try again.", variant: "destructive" });
    }
  };

  const getSyncIcon = () => {
    if (!isClient) return <RefreshCw className="mr-2 h-4 w-4 animate-spin" />;
    switch (syncStatus) {
      case 'syncing':
        return <RefreshCw className="mr-2 h-4 w-4 animate-spin" />;
      case 'synced':
        return <CheckCircle className="mr-2 h-4 w-4 text-green-500" />;
      case 'error':
        return <AlertCircle className="mr-2 h-4 w-4 text-destructive" />;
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
      case 'idle':
      default:
        return "Data Sync";
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="ghost" 
          className={cn(
            "relative h-9 w-9 rounded-full", // Adjusted size for slightly larger avatar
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
                <DropdownMenuItem key={item.title} onClick={handleDataSync} disabled={syncStatus === 'syncing'}>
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
  );
}