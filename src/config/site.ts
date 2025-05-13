
import type { NavItem } from '@/lib/types/nav';
import { LayoutDashboard, Package, FileText, Truck, ShoppingCart, BarChart2 as BarChart, Settings, Users, BookOpen, FileQuestion, FileCheck, ListChecks, FileArchive, LogOut, CloudCog } from 'lucide-react'; // Added more specific icons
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
      icon: FileText, // Icon for creating/viewing list
    },
    {
      title: 'Fulfillment', 
      href: '/fulfillment',
      icon: Truck, // Icon for fulfillment actions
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
    {
      title: 'Audit Log',
      href: '/audit-log',
      icon: FileArchive,
    },
    {
      title: 'Settings',
      href: '/settings',
      icon: Settings,
    },
  ] satisfies NavItem[],
  userNav: [ // Example user-specific navigation items for UserNav component
    { title: "Profile", href: "/profile", icon: Users },
    { title: "Data Sync", href: "/sync-status", icon: CloudCog }, // Example
    { title: "Logout", action: "logout", icon: LogOut }, // For actions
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
