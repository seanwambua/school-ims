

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
  SidebarMenuSub, // Import for sub-menus
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from '@/components/ui/sidebar';
import { siteConfig } from '@/config/site';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
// Tooltip components are now handled internally by SidebarMenuButton via its `tooltip` prop
import type { LucideIcon } from 'lucide-react'; // Import LucideIcon type

// Import specific icons used in the navigation
import { LayoutDashboard, Package, FileText, Truck, ShoppingCart, BarChart, Settings as SettingsIcon, Users, BookOpen } from 'lucide-react'; // Removed ListChecks

// Map slugs to icons
const iconMap: Record<string, LucideIcon> = {
  '/': LayoutDashboard,
  '/inventory': Package,
  '/requisitions': FileText,
  '/issuance': Truck,
  '/purchase-orders': ShoppingCart,
  '/reports': BarChart,
  '/settings': SettingsIcon,
  // '/settings/audit-log': ListChecks, // Removed Audit Log icon mapping
  '/settings/staff': Users,
  '/settings/grades': BookOpen,
};


export function VerticalNav() {
  const pathname = usePathname();
  const { state: sidebarState, isMobile } = useSidebar(); // Get sidebar state and isMobile
  const [openSubMenus, setOpenSubMenus] = React.useState<Record<string, boolean>>({});

  const toggleSubMenu = (href: string) => {
    setOpenSubMenus(prev => ({ ...prev, [href]: !prev[href] }));
  };

  // Close submenus when sidebar collapses, unless on mobile (where it's a sheet)
  React.useEffect(() => {
    if (sidebarState === 'collapsed' && !isMobile) {
      setOpenSubMenus({});
    }
  }, [sidebarState, isMobile]);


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
            // Check if the current path or any sub-item path is active
            const isActive = item.href === pathname || (item.subItems && item.subItems.some(sub => sub.href === pathname));
            const isSubMenuOpen = item.href ? openSubMenus[item.href] || false : false;

            return (
              item.href && IconComponent && (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    isActive={isActive && !item.subItems} // Main item active only if no sub-items are active
                    onClick={item.subItems ? () => toggleSubMenu(item.href as string) : undefined}
                    className="justify-start w-full"
                    tooltip={item.title} // Use the built-in tooltip prop of SidebarMenuButton
                    data-state={item.subItems && isSubMenuOpen ? "open" : "closed"}
                  >
                    <Link href={item.href} className="flex items-center gap-2 w-full">
                      <IconComponent className="shrink-0" />
                      <span className={cn("truncate", sidebarState === 'collapsed' && !isMobile && 'hidden', isMobile && 'inline-block')}>
                        {item.title}
                      </span>
                    </Link>
                    {/* TODO: Add Chevron for sub-menu items if sidebar is expanded and not mobile */}
                  </SidebarMenuButton>
                  {item.subItems && (sidebarState === 'expanded' || isMobile) && isSubMenuOpen && (
                    <SidebarMenuSub>
                      {item.subItems.map(subItem => {
                        const SubIconComponent = subItem.href ? iconMap[subItem.href] : null;
                        const isSubActive = pathname === subItem.href;
                        return (
                          subItem.href && (
                            <SidebarMenuSubItem key={subItem.href}>
                              <SidebarMenuSubButton
                                asChild
                                isActive={isSubActive}
                              >
                                <Link href={subItem.href} className="flex items-center gap-2 w-full">
                                  {SubIconComponent && <SubIconComponent className="shrink-0 size-3.5" />}
                                  <span className="truncate">{subItem.title}</span>
                                </Link>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          )
                        )
                      })}
                    </SidebarMenuSub>
                  )}
                </SidebarMenuItem>
              )
            );
          })}
        </SidebarMenu>
      </SidebarContent>
    </Sidebar>
  );
}
