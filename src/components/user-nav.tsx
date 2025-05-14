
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
import { getEncryptionStatus, encryptAllStoreData, decryptAllStoreData, type EncryptionStatus as LocalStorageEncryptionStatus } from '@/lib/localStorageEncryptionService';

export function UserNav() {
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

  const handleToggleEncryption = async () => {
    if (typeof window === 'undefined' || isProcessingEncryption) return;
    
    setIsProcessingEncryption(true);
    const currentStatus = getEncryptionStatus(); // Get status before operation
    let result: { success: boolean; message: string };

    if (currentStatus === 'decrypted' || currentStatus === 'unknown') {
      result = encryptAllStoreData();
    } else {
      result = decryptAllStoreData();
    }

    const newStatus = getEncryptionStatus(); // Get status after operation
    setEncryptionStatus(newStatus); // Update UI immediately based on actual new status

    if (result.success) {
      toast({ title: "Storage Encryption", description: result.message });
      // Reload only if the status actually changed, or if we want to ensure re-hydration.
      // For simplicity and to ensure stores re-read, a reload is generally good.
      setTimeout(() => window.location.reload(), 2000); 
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
    if (isProcessingEncryption) return "Status: Processing...";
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
        <DropdownMenuContent className="w-60" align="end" forceMount>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none">User</p>
              <p className="text-xs leading-none text-muted-foreground">
                user@example.com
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
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
