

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
import { ChevronDown, ChevronRight } from 'lucide-react'; 

// Import specific icons used in the navigation
import { LayoutDashboard, Package, FileText, Truck, ShoppingCart, BarChart, Settings as SettingsIcon, Users, BookOpen } from 'lucide-react';

// Map slugs to icons
const iconMap: Record<string, LucideIcon> = {
  '/': LayoutDashboard,
  '/inventory': Package,
  '/requisitions': FileText, // This will be the list view
  '/fulfillment': Truck,    // This will handle actionable requisitions + fulfillment log
  '/purchase-orders': ShoppingCart,
  '/reports': BarChart,
  '/settings': SettingsIcon,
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
     if (pathname === '/settings' && !openSubMenus['/settings']) {
        const currentlyOpen = Object.keys(openSubMenus).find(key => openSubMenus[key]);
        if (currentlyOpen && currentlyOpen !== '/settings') {
          setOpenSubMenus({});
        }
    }

  }, [sidebarState, isMobile, pathname, openSubMenus]);


  return (
    <Sidebar collapsible="icon" variant="sidebar" className="border-r">
      <SidebarHeader className="p-0"> 
        <div className={cn(
            "flex items-center justify-between gap-2",
            sidebarState === 'collapsed' && !isMobile ? "px-1 py-2 h-[55px]" : "p-2 h-[57px]" 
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
            // For fulfillment, it's active if path starts with /fulfillment OR /requisitions?action=... (handled by specific active logic)
            // For requisitions list, it's active if path is exactly /requisitions
            let isActive = false;
            if (item.href === '/') {
              isActive = pathname === '/';
            } else if (item.href === '/requisitions') {
              isActive = pathname === '/requisitions';
            } else if (item.href === '/fulfillment') {
              isActive = pathname.startsWith('/fulfillment');
            } else if (item.href) {
              isActive = pathname.startsWith(item.href);
            }
            
            const hasSubItems = item.subItems && item.subItems.length > 0 && item.href !== '/settings'; 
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
                      {item.subItems!.map(subItem => { 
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



