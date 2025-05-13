
import type { NavItem } from '@/lib/types/nav';
import { LayoutDashboard, Package, FileText, Truck, ShoppingCart, BarChart2 as BarChart, Settings, Users, BookOpen, FileQuestion, FileCheck, ListChecks, FileArchive, LogOut, CloudCog, History, UserCog } from 'lucide-react'; // Added more specific icons
import type { LucideIcon } from 'lucide-react';

export type SiteConfig = typeof siteConfig;

export const siteConfig = {
  name: 'SchoolFlow Inventory',
  description: 'Streamline school inventory management, requisitions, and purchase orders.',
  mainNav: [
    {
      title: 'Dashboard',
      href: '/',
      icon: LayoutDashboard,
    },
    {
      title: 'Inventory',
      href: '/inventory',
      icon: Package,
    },
    {
      title: 'Requisitions',
      href: '/requisitions',
      icon: FileText, 
    },
    {
      title: 'Fulfillment', 
      href: '/fulfillment',
      icon: Truck, 
    },
    {
        title: 'Purchase Orders',
        href: '/purchase-orders',
        icon: ShoppingCart,
    },
    {
      title: 'Reports',
      href: '/reports',
      icon: BarChart,
    },
    // Removed Audit Log and Settings from mainNav
  ] satisfies NavItem[],
  userNav: [ 
    { title: "Profile", href: "/profile", icon: Users }, // Kept as example, can be implemented or removed
    { title: "Audit Log", href: "/audit-log", icon: History },
    { title: "Settings", href: "/settings", icon: UserCog }, // Changed icon for user-related settings
    { title: "Data Sync", href: "/sync-status", icon: CloudCog }, 
    { title: "Logout", action: "logout", icon: LogOut }, 
  ],
  links: {
    // Add external links if needed, e.g., github, docs
  },
};

// NavItem definition is in src/lib/types/nav.ts, ensure it matches.
// Re-exporting or referencing from there is also an option.
export interface NavItem {
  title: string;
  href?: string;
  disabled?: boolean;
  external?: boolean;
  icon?: LucideIcon;
  label?: string;
  description?: string;
  subItems?: NavItem[];
  action?: string; // For non-link actions like logout
}

