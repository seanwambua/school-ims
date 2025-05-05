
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
} from '@/components/ui/sidebar';
import { siteConfig } from '@/config/site';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import { TooltipContent } from '@/components/ui/tooltip'; // Import TooltipContent if needed for icons

// Import specific icons used in the navigation
import { LayoutDashboard, Package, FileText, Truck, BarChart, Settings as SettingsIcon } from 'lucide-react';

// Map slugs to icons
const iconMap: Record<string, React.ElementType> = {
  '/': LayoutDashboard,
  '/inventory': Package,
  '/requisitions': FileText,
  '/issuance': Truck, // Using Truck as a stand-in for issuance/movement
  '/purchase-orders': FileText, // Using FileText again, consider a shopping cart if Purchase Orders page is distinct
  '/reports': BarChart,
  '/settings': SettingsIcon,
};


export function VerticalNav() {
  const pathname = usePathname();

  return (
    <Sidebar collapsible="icon"> {/* Use icon collapse style */}
      <SidebarHeader>
        <div className="flex items-center justify-between gap-2 p-2">
           <Link href="/" className="flex items-center gap-2 overflow-hidden">
             <Icons.logo className="size-6 shrink-0" />
             <span className="truncate font-semibold">{siteConfig.name}</span>
           </Link>
           <SidebarTrigger className="hidden md:flex" /> {/* Trigger for desktop collapse/expand */}
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarMenu>
          {siteConfig.mainNav.map((item) => {
            const IconComponent = item.href ? iconMap[item.href] : null;
            return (
              item.href && (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === item.href}
                    tooltip={item.title} // Show title as tooltip when collapsed
                  >
                    <Link href={item.href}>
                      {IconComponent && <IconComponent />}
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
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
