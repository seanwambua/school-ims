
"use client";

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
import { LogOut, Settings, User, Cloud } from "lucide-react"; // Added Cloud icon
import { useEffect, useState } from "react";

// Placeholder function for user data - replace with actual auth logic
const getUser = () => {
  // In a real app, fetch user data from context or auth service
  return {
    name: "Admin User",
    email: "admin@school.org",
    avatar: "https://picsum.photos/100/100", // Placeholder avatar, removed ?random=1
  };
};

export function UserNav() {
  const user = getUser();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Placeholder function for sign out - replace with actual auth logic
  const handleSignOut = () => {
    console.log("Signing out...");
    // Add sign out logic here
  };

  // Placeholder for sync status - in a real app, this would come from a global state or service
  // Moved isSynced logic into useEffect to avoid hydration mismatch if it were dynamic
  const [isSynced, setIsSynced] = useState(true); // Default to true, can be updated
  useEffect(() => {
    // In a real app, this would check actual sync status
    // For now, just simulating it might change:
    // setIsSynced(navigator.onLine); // Example of a dynamic check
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
          <DropdownMenuItem>
             <User className="mr-2 h-4 w-4" />
            <span>Profile</span>
            <DropdownMenuShortcut>⇧⌘P</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem>
            <Settings className="mr-2 h-4 w-4" />
            <span>Settings</span>
            <DropdownMenuShortcut>⌘S</DropdownMenuShortcut>
          </DropdownMenuItem>
           <DropdownMenuItem>
            <Cloud className={`mr-2 h-4 w-4 ${isSynced ? 'text-green-500' : 'text-yellow-500 animate-pulse'}`} />
            <span>{isClient ? (isSynced ? "Data Synced" : "Syncing...") : "Loading sync..."}</span>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleSignOut}>
           <LogOut className="mr-2 h-4 w-4" />
          <span>Log out</span>
          <DropdownMenuShortcut>⇧⌘Q</DropdownMenuShortcut>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

