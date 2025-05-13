
"use client";

import Link from 'next/link'; // Import Link
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LogOut, Settings, User, Cloud, History, UserCog } from "lucide-react"; 
import { useEffect, useState } from "react";
import { siteConfig } from '@/config/site'; // Import siteConfig for userNav items

// Placeholder function for user data - replace with actual auth logic
const getUser = () => {
  return {
    name: "Admin User",
    email: "admin@school.org",
    avatar: "https://picsum.photos/100/100", 
  };
};

export function UserNav() {
  const user = getUser();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const handleSignOut = () => {
    console.log("Signing out...");
    // Add sign out logic here
  };

  const [isSynced, setIsSynced] = useState(true); 
  useEffect(() => {
    // Simulate sync status
  }, []);


  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-8 w-8 rounded-full">
          <Avatar className="h-8 w-8">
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
                    {/* Add shortcut if defined, though less common for links */}
                  </Link>
                </DropdownMenuItem>
              );
            }
            if (item.action === "logout") {
              return (
                <DropdownMenuItem key={item.title} onClick={handleSignOut}>
                  {item.icon && <item.icon className="mr-2 h-4 w-4" />}
                  <span>{item.title}</span>
                  {/* Add shortcut if defined */}
                </DropdownMenuItem>
              );
            }
            // Handle other non-href, non-action items like Data Sync (if it's not a link)
            if (item.title === "Data Sync") { // Example for non-link item
                 return (
                    <DropdownMenuItem key={item.title}>
                        {item.icon && <item.icon className={`mr-2 h-4 w-4 ${isClient && isSynced ? 'text-green-500' : (isClient ? 'text-yellow-500 animate-pulse' : 'text-muted-foreground')}`} />}
                        <span>{isClient ? (isSynced ? "Data Synced" : "Syncing...") : "Loading sync..."}</span>
                    </DropdownMenuItem>
                 );
            }
            return null;
          })}
        </DropdownMenuGroup>
        {/* Removed specific logout item as it's now handled by the loop if present in siteConfig.userNav */}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

