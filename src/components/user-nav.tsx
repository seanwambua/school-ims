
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
import { LogOut, UserCog, CloudCog, History, CheckCircle, AlertCircle, RefreshCw, Shield, ShieldOff } from "lucide-react";
import * as React from "react";
import { siteConfig } from '@/config/site';
import { useToast } from "@/hooks/use-toast";
import { cn } from '@/lib/utils';
import { useUser, useClerk } from '@clerk/nextjs';
import { Skeleton } from './ui/skeleton';
import { getEncryptionStatus, encryptAllStoreData, decryptAllStoreData, type EncryptionStatus as LocalStorageEncryptionStatus } from '@/lib/localStorageEncryptionService';

export function UserNav() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const { toast } = useToast();
  const [isClient, setIsClient] = React.useState(false);
  const [encryptionStatus, setEncryptionStatus] = React.useState<LocalStorageEncryptionStatus>('unknown');
  const [isProcessingEncryption, setIsProcessingEncryption] = React.useState(false);

  React.useEffect(() => {
    setIsClient(true);
    if (typeof window !== 'undefined') {
      setEncryptionStatus(getEncryptionStatus());
    }
  }, []);

  const handleSignOut = async () => {
    try {
      await signOut(() => {});
      toast({ title: "Logged Out", description: "You have been successfully logged out." });
    } catch (error) {
      console.error("Error signing out: ", error);
      toast({ title: "Logout Failed", description: "Could not sign out. Please try again.", variant: "destructive" });
    }
  };

  const handleToggleEncryption = async () => {
    if (typeof window === 'undefined') return;
    setIsProcessingEncryption(true);
    let result: { success: boolean; message: string };

    if (encryptionStatus === 'decrypted' || encryptionStatus === 'unknown') {
      result = encryptAllStoreData();
    } else {
      result = decryptAllStoreData();
    }

    if (result.success) {
      toast({ title: "Storage Encryption", description: result.message });
      setEncryptionStatus(getEncryptionStatus());
      // Important: Force a reload for Zustand stores to re-hydrate with the new localStorage state
      setTimeout(() => window.location.reload(), 1500); 
    } else {
      toast({ title: "Storage Encryption Error", description: result.message, variant: "destructive" });
    }
    setIsProcessingEncryption(false);
  };

  const getEncryptionIcon = () => {
    if (!isClient || encryptionStatus === 'unknown' || isProcessingEncryption) return <RefreshCw className="mr-2 h-4 w-4 animate-spin" />;
    return encryptionStatus === 'encrypted' ? <Shield className="mr-2 h-4 w-4 text-primary" /> : <ShieldOff className="mr-2 h-4 w-4 text-muted-foreground" />;
  };

  const getEncryptionText = () => {
    if (!isClient || encryptionStatus === 'unknown') return "Checking Encryption...";
    if (isProcessingEncryption) return encryptionStatus === 'encrypted' ? "Decrypting..." : "Encrypting...";
    return encryptionStatus === 'encrypted' ? "Decrypt Storage" : "Encrypt Storage";
  };
   const getEncryptionStatusText = () => {
    if (!isClient || encryptionStatus === 'unknown') return "Status: Unknown";
    return encryptionStatus === 'encrypted' ? "Status: Encrypted" : "Status: Decrypted";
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
          <Button variant="ghost" className={cn("relative h-8 w-8 rounded-full", encryptionStatus === 'encrypted' && "ring-2 ring-primary/50")}>
            <Avatar className="h-8 w-8">
              <AvatarImage src={user?.imageUrl} alt={user?.fullName || user?.primaryEmailAddress?.emailAddress} data-ai-hint="user avatar" />
              <AvatarFallback>{(user?.fullName || user?.primaryEmailAddress?.emailAddress || 'U').charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-60" align="end" forceMount>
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
             {siteConfig.userNav.filter(item => item.action !== 'logout' && item.action !== 'encryption_toggle').map((item) => (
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
           <DropdownMenuItem onSelect={handleToggleEncryption} disabled={isProcessingEncryption || !isClient || encryptionStatus === 'unknown'}>
            {getEncryptionIcon()}
            <span>{getEncryptionText()}</span>
             {isClient && <span className="ml-auto text-xs text-muted-foreground">{getEncryptionStatusText()}</span>}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={handleSignOut}>
            <LogOut className="mr-2 h-4 w-4" />
            <span>Log out</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
