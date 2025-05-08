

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
  useSidebar, 
  SidebarMenuSub, 
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from '@/components/ui/sidebar';
import { siteConfig } from '@/config/site';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react'; 
import { ChevronDown, ChevronRight } from 'lucide-react'; // Import chevrons

// Import specific icons used in the navigation
import { LayoutDashboard, Package, FileText, Truck, ShoppingCart, BarChart, Settings as SettingsIcon, Users, BookOpen } from 'lucide-react';

// Map slugs to icons
const iconMap: Record<string, LucideIcon> = {
  '/': LayoutDashboard,
  '/inventory': Package,
  '/requisitions': FileText,
  '/issuance': Truck,
  '/purchase-orders': ShoppingCart,
  '/reports': BarChart,
  '/settings': SettingsIcon,
  // Sub-page icons are no longer needed here as they are not separate nav items
};


export function VerticalNav() {
  const pathname = usePathname();
  const { state: sidebarState, isMobile } = useSidebar(); 
  const [openSubMenus, setOpenSubMenus] = React.useState<Record<string, boolean>>({});

  const toggleSubMenu = (href: string) => {
    setOpenSubMenus(prev => ({ ...prev, [href]: !prev[href] }));
  };

  React.useEffect(() => {
    if (sidebarState === 'collapsed' && !isMobile) {
      setOpenSubMenus({});
    }
     // Close submenus if a main settings link is clicked and it's not the one being opened/closed
     if (pathname === '/settings' && !openSubMenus['/settings']) {
        // If we are on /settings and its submenu isn't explicitly open (or doesn't exist anymore), close others.
        // This might need more nuanced logic if /settings itself becomes a parent of other *direct* sub-pages again.
        const currentlyOpen = Object.keys(openSubMenus).find(key => openSubMenus[key]);
        if (currentlyOpen && currentlyOpen !== '/settings') {
          setOpenSubMenus({});
        }
    }

  }, [sidebarState, isMobile, pathname, openSubMenus]);


  return (
    <Sidebar collapsible="icon" variant="sidebar" className="border-r">
      <SidebarHeader className="p-0"> {/* Removed default padding */}
        <div className={cn(
            "flex items-center justify-between gap-2",
            sidebarState === 'collapsed' && !isMobile ? "px-1 py-2 h-[55px]" : "p-2 h-[57px]" // Adjusted padding for collapsed state
          )}
        >
           <Link href="/" className="flex items-center gap-2 overflow-hidden flex-1 min-w-0">
             <Icons.logo className={cn("shrink-0", sidebarState === 'collapsed' && !isMobile ? "size-5" : "size-6")} />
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
            // For top-level items, isActive is true if the current path starts with the item's href.
            // For the settings page, it's active if pathname is exactly /settings.
            const isActive = item.href === '/' ? pathname === '/' : (item.href && pathname.startsWith(item.href));
            
            // Sub-menus are no longer directly navigable for staff/grades as they are popovers.
            // The 'Settings' item itself might or might not have subItems depending on future design.
            // For now, we treat it as a direct link.
            const hasSubItems = item.subItems && item.subItems.length > 0 && item.href !== '/settings'; // Exclude /settings from having collapsible subnav in sidebar
            const isSubMenuOpen = item.href ? openSubMenus[item.href] || false : false;
            
            return (
              item.href && IconComponent && (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    isActive={isActive && !hasSubItems} 
                    onClick={hasSubItems ? () => toggleSubMenu(item.href as string) : undefined}
                    className="justify-start w-full"
                    tooltip={item.title} 
                    data-state={hasSubItems && isSubMenuOpen ? "open" : "closed"}
                  >
                     <Link href={item.href} className={cn("flex items-center gap-2 flex-1", !hasSubItems && "w-full")}>
                      <IconComponent className="shrink-0" />
                       <span className={cn("truncate", sidebarState === 'collapsed' && !isMobile && 'hidden', isMobile && 'inline-block')}>
                        {item.title}
                      </span>
                    </Link>
                    {hasSubItems && (sidebarState === 'expanded' || isMobile) && (
                      isSubMenuOpen ? <ChevronDown className="h-4 w-4 shrink-0 transition-transform duration-200" /> : <ChevronRight className="h-4 w-4 shrink-0 transition-transform duration-200" />
                    )}
                  </SidebarMenuButton>
                  {hasSubItems && (sidebarState === 'expanded' || isMobile) && isSubMenuOpen && (
                    <SidebarMenuSub>
                      {item.subItems!.map(subItem => { // Added non-null assertion as hasSubItems checks this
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

