
import type { NavItem } from '@/lib/types/nav';
import type { LucideIcon } from 'lucide-react'; // Import LucideIcon type

// Import icons directly for type safety if needed, or rely on mapping in VerticalNav
import { LayoutDashboard, Package, FileText, Truck, ShoppingCart, BarChart, Settings } from 'lucide-react';


export type SiteConfig = typeof siteConfig;

export const siteConfig = {
  name: 'SchoolFlow Inventory',
  description: 'Streamline school inventory management, requisitions, and purchase orders.',
  mainNav: [
    {
      title: 'Dashboard',
      href: '/',
      // icon: LayoutDashboard, 
    },
    {
      title: 'Inventory',
      href: '/inventory',
      // icon: Package,
    },
    {
      title: 'Requisitions', // This link is for viewing the list / creating new
      href: '/requisitions',
      // icon: FileText,
    },
    {
      title: 'Fulfillment', // This page handles actionable requisitions & fulfillment log
      href: '/fulfillment', 
      // icon: Truck, 
    },
    {
        title: 'Purchase Orders',
        href: '/purchase-orders',
        // icon: ShoppingCart, 
    },
    {
      title: 'Reports',
      href: '/reports',
      // icon: BarChart,
    },
    {
      title: 'Settings',
      href: '/settings', 
      // icon: Settings,
    },
  ] satisfies NavItem[],
  links: {
    // Add external links if needed, e.g., github, docs
  },
};

// Define NavItem type with optional icon
export interface NavItem {
  title: string;
  href?: string;
  disabled?: boolean;
  external?: boolean;
  icon?: LucideIcon; // Allow Lucide icons
  label?: string;
  description?: string;
  subItems?: NavItem[]; // Add subItems for nested navigation
}


