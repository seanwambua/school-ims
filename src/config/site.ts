
import type { NavItem } from '@/lib/types/nav';
import type { LucideIcon } from 'lucide-react'; // Import LucideIcon type

// Import icons directly for type safety if needed, or rely on mapping in VerticalNav
import { LayoutDashboard, Package, FileText, Truck, ShoppingCart, BarChart, Settings, ListChecks } from 'lucide-react';


export type SiteConfig = typeof siteConfig;

export const siteConfig = {
  name: 'SchoolFlow Inventory',
  description: 'Streamline school inventory management, requisitions, and purchase orders.',
  mainNav: [
    {
      title: 'Dashboard',
      href: '/',
      // icon: LayoutDashboard, // Optional: reference icon component directly
    },
    {
      title: 'Inventory',
      href: '/inventory',
      // icon: Package,
    },
    {
      title: 'Requisitions',
      href: '/requisitions',
      // icon: FileText,
    },
    {
      title: 'Issuance',
      href: '/issuance',
      // icon: Truck,
    },
    {
        title: 'Purchase Orders',
        href: '/purchase-orders',
        // icon: ShoppingCart, // Updated icon reference
    },
    {
      title: 'Reports',
      href: '/reports',
      // icon: BarChart,
    },
    {
      title: 'Settings',
      href: '/settings', // For managing items, staff, grades etc.
      // icon: Settings,
       subItems: [ // Example for sub-items under Settings
        {
          title: 'General',
          href: '/settings', // Main settings page
        },
        {
          title: 'Staff Management',
          href: '/settings/staff',
        },
        {
          title: 'Grade Management',
          href: '/settings/grades',
        },
        {
          title: 'Audit Log',
          href: '/settings/audit-log',
          icon: ListChecks, // Assigning an icon here if VerticalNav handles sub-item icons
        },
      ],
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

