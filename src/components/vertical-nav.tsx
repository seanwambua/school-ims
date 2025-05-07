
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
// Tooltip components are now handled internally by SidebarMenuButton via its `tooltip` prop
import type { LucideIcon } from 'lucide-react'; // Import LucideIcon type

// Import specific icons used in the navigation
import { LayoutDashboard, Package, FileText, Truck, ShoppingCart, BarChart, Settings as SettingsIcon } from 'lucide-react';

// Map slugs to icons
const iconMap: Record<string, LucideIcon> = {
  '/': LayoutDashboard,
  '/inventory': Package,
  '/requisitions': FileText,
  '/issuance': Truck,
  '/purchase-orders': ShoppingCart,
  '/reports': BarChart,
  '/settings': SettingsIcon,
};


export function VerticalNav() {
  const pathname = usePathname();
  const { state: sidebarState, isMobile } = useSidebar(); // Get sidebar state and isMobile

  return (
    <Sidebar collapsible="icon" variant="sidebar">
      <SidebarHeader>
        <div className="flex items-center justify-between gap-2 p-2">
           <Link href="/" className="flex items-center gap-2 overflow-hidden flex-1 min-w-0">
             <Icons.logo className="size-6 shrink-0" />
             <span className={cn("truncate font-semibold", sidebarState === 'collapsed' && !isMobile && 'hidden', isMobile && 'inline-block')}>
                {siteConfig.name}
            </span>
           </Link>
           <SidebarTrigger className="hidden md:flex" />
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarMenu>
          {siteConfig.mainNav.map((item) => {
            const IconComponent = item.href ? iconMap[item.href] : null;
            const isActive = pathname === item.href;

            return (
              item.href && IconComponent && (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    isActive={isActive}
                    className="justify-start w-full"
                    tooltip={item.title} // Use the built-in tooltip prop of SidebarMenuButton
                  >
                    <Link href={item.href} className="flex items-center gap-2 w-full">
                      <IconComponent className="shrink-0" />
                      <span className={cn("truncate", sidebarState === 'collapsed' && !isMobile && 'hidden', isMobile && 'inline-block')}>
                        {item.title}
                      </span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )
            );
          })}
        </SidebarMenu>
      </SidebarContent>
    </Sidebar>
  );
}

