
'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarTrigger,
  useSidebar, // Import useSidebar hook
} from '@/components/ui/sidebar';
import { siteConfig } from '@/config/site';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'; // Import Tooltip components
import type { LucideIcon } from 'lucide-react'; // Import LucideIcon type

// Import specific icons used in the navigation
import { LayoutDashboard, Package, FileText, Truck, ShoppingCart, BarChart, Settings as SettingsIcon } from 'lucide-react'; // Changed icon for PO

// Map slugs to icons
const iconMap: Record<string, LucideIcon> = {
  '/': LayoutDashboard,
  '/inventory': Package,
  '/requisitions': FileText,
  '/issuance': Truck, // Using Truck as a stand-in for issuance/movement
  '/purchase-orders': ShoppingCart, // Changed to ShoppingCart
  '/reports': BarChart,
  '/settings': SettingsIcon,
};


export function VerticalNav() {
  const pathname = usePathname();
  const { state: sidebarState, isMobile } = useSidebar(); // Get sidebar state and isMobile

  return (
    // Use icon collapse style, enable floating on desktop, inset for main content
    <Sidebar collapsible="icon" variant="sidebar">
      <SidebarHeader>
        <div className="flex items-center justify-between gap-2 p-2">
           <Link href="/" className="flex items-center gap-2 overflow-hidden flex-1 min-w-0"> {/* Ensure link takes space */}
             <Icons.logo className="size-6 shrink-0" />
             {/* Hide text when collapsed */}
             <span className={cn("truncate font-semibold", sidebarState === 'collapsed' && !isMobile && 'hidden', isMobile && 'inline-block')}>
                {siteConfig.name}
            </span>
           </Link>
           <SidebarTrigger className="hidden md:flex" /> {/* Trigger for desktop collapse/expand */}
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarMenu>
          {siteConfig.mainNav.map((item) => {
            const IconComponent = item.href ? iconMap[item.href] : null;
            const isActive = pathname === item.href;

            return (
              item.href && IconComponent && ( // Ensure href and IconComponent exist
                <SidebarMenuItem key={item.href}>
                  {/* Use Tooltip for collapsed state */}
                   <Tooltip>
                      <TooltipTrigger asChild>
                         <SidebarMenuButton
                            // asChild // Removed asChild from SidebarMenuButton
                            isActive={isActive}
                            className="justify-start w-full" // Ensure icon and text align left, and button takes full width for TooltipTrigger
                         >
                            <Link href={item.href} className="flex items-center gap-2 w-full">
                              <IconComponent className="shrink-0" /> {/* Ensure icon doesn't shrink */}
                              {/* Hide text when collapsed on desktop, show on mobile */}
                              <span className={cn("truncate", sidebarState === 'collapsed' && !isMobile && 'hidden', isMobile && 'inline-block')}>
                                {item.title}
                              </span>
                            </Link>
                          </SidebarMenuButton>
                      </TooltipTrigger>
                       {/* Show tooltip only when collapsed on desktop */}
                      {sidebarState === 'collapsed' && !isMobile && (
                           <TooltipContent side="right" align="center">
                              {item.title}
                           </TooltipContent>
                      )}
                   </Tooltip>
                </SidebarMenuItem>
              )
            );
          })}
        </SidebarMenu>
      </SidebarContent>
      {/* Optional SidebarFooter */}
    </Sidebar>
  );
}

