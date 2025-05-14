
import type { NavItem } from '@/lib/types/nav';
import { LayoutDashboard, Package, FileText, Truck, ShoppingCart, BarChart2 as BarChart, Settings, Users, BookOpen, FileQuestion, FileCheck, ListChecks, FileArchive, LogOut, CloudCog, History, UserCog, Shield } from 'lucide-react'; // Added Shield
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
      title: 'Teaching', // New "Teaching" page
      href: '/teaching',
      icon: Users, // Using Users icon, ensure it's imported
    },
    {
      title: 'Reports',
      href: '/reports',
      icon: BarChart,
    },
  ] satisfies NavItem[],
  userNav: [ 
    { title: "Audit Log", href: "/audit-log", icon: History },
    { title: "Settings", href: "/settings", icon: Settings },  // Changed icon to general Settings
    { title: "Toggle Encryption", action: "encryption_toggle", icon: Shield }, 
    { title: "Logout", action: "logout", icon: LogOut }, 
  ],
  links: {
  },
};

export interface NavItem {
  title: string;
  href?: string;
  disabled?: boolean;
  external?: boolean;
  icon?: LucideIcon;
  label?: string;
  description?: string;
  subItems?: NavItem[];
  action?: 'logout' | 'sync' | 'encryption_toggle' | string; 
}
