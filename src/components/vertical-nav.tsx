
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
  const { state: sidebarState } = useSidebar(); // Get sidebar state

  return (
    // Use icon collapse style, enable floating on desktop, inset for main content
    <Sidebar collapsible="icon" variant="sidebar">
      <SidebarHeader>
        <div className="flex items-center justify-between gap-2 p-2">
           <Link href="/" className="flex items-center gap-2 overflow-hidden flex-1 min-w-0"> {/* Ensure link takes space */}
             <Icons.logo className="size-6 shrink-0" />
             {/* Hide text when collapsed */}
             <span className={cn("truncate font-semibold", sidebarState === 'collapsed' && 'hidden')}>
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
                            asChild
                            isActive={isActive}
                            // tooltip={item.title} // Tooltip prop is handled by Tooltip component now
                            className="justify-start" // Ensure icon and text align left
                         >
                            <Link href={item.href}>
                              <IconComponent className="shrink-0" /> {/* Ensure icon doesn't shrink */}
                              {/* Hide text when collapsed */}
                              <span className={cn(sidebarState === 'collapsed' && 'hidden')}>
                                {item.title}
                              </span>
                            </Link>
                          </SidebarMenuButton>
                      </TooltipTrigger>
                       {/* Show tooltip only when collapsed */}
                      {sidebarState === 'collapsed' && (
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
