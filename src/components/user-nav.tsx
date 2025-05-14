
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
import { Settings, Shield, ShieldOff, RefreshCw } from "lucide-react"; 
import * as React from "react";
import { siteConfig } from '@/config/site';
import { useToast } from "@/hooks/use-toast";
import { cn } from '@/lib/utils';
import { Skeleton } from './ui/skeleton';
import { getEncryptionStatus, encryptAllStoreData, decryptAllStoreData, type EncryptionStatus as LocalStorageEncryptionStatus, type ProgressCallback } from '@/lib/localStorageEncryptionService';
import { Progress } from "@/components/ui/progress"; // Import Progress component

export function UserNav() {
  const { toast } = useToast();
  const [isClient, setIsClient] = React.useState(false);
  const [encryptionStatus, setEncryptionStatus] = React.useState<LocalStorageEncryptionStatus>('unknown');
  const [isProcessingEncryption, setIsProcessingEncryption] = React.useState(false);
  const [encryptionProgress, setEncryptionProgress] = React.useState(0);

  React.useEffect(() => {
    setIsClient(true);
    if (typeof window !== 'undefined') {
      setEncryptionStatus(getEncryptionStatus());
    }
  }, []);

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
        toast({ title: "Storage Encryption", description: `${result.message}` });
         // Optionally reload or prompt user to reload
         setTimeout(() => window.location.reload(), 2500);
      } else {
        toast({ title: "Storage Encryption Error", description: result.message, variant: "destructive" });
      }
    } catch (error: any) {
        toast({ title: "Encryption Operation Failed", description: error.message || "An unexpected error occurred.", variant: "destructive" });
        setEncryptionStatus(getEncryptionStatus()); // Re-fetch status in case of error
    } finally {
        // Ensure processing state and progress are reset after a delay to allow toast to be seen,
        // especially if not reloading.
        setTimeout(() => {
            setIsProcessingEncryption(false);
            setEncryptionProgress(0);
        }, result && result.success ? 2500 : 500); // Longer delay on success if reload is planned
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

  if (!isClient) { 
    return <Skeleton className="h-8 w-8 rounded-full" />; 
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className={cn("relative h-8 w-8 rounded-full", encryptionStatus === 'encrypted' && "ring-2 ring-primary/50")}>
            <Avatar className="h-8 w-8">
              <AvatarImage src="https://picsum.photos/id/1005/32/32" alt="User Avatar" data-ai-hint="user avatar" />
              <AvatarFallback>U</AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-64" align="end" forceMount>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none">Admin User</p>
              <p className="text-xs leading-none text-muted-foreground">
                admin@schoolflow.dev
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
           <DropdownMenuItem 
            onSelect={(e) => { e.preventDefault(); handleToggleEncryption(); }} 
            disabled={isProcessingEncryption || !isClient || encryptionStatus === 'unknown'}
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
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
