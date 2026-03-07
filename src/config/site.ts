
import type { NavItem } from '@/lib/types/nav';
import { LayoutDashboard, Package, FileText, Truck, ShoppingCart, BarChart2 as BarChart, Settings, Users, BookOpen, FileQuestion, FileCheck, ListChecks, FileArchive, LogOut, CloudCog, History, UserCog, Shield, RefreshCw } from 'lucide-react'; 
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
      title: 'Staff',
      href: '/staff', 
      icon: Users, 
    },
    {
      title: 'Grades',
      href: '/grades',
      icon: BookOpen,
    },
    {
      title: 'Reports',
      href: '/reports',
      icon: BarChart,
    },
  ] satisfies NavItem[],
  userNav: [ 
    { title: "Audit Log", href: "/audit-log", icon: History },
    { title: "Settings", href: "/settings", icon: Settings },
    { title: "Refresh Data", action: "refresh_data", icon: RefreshCw },
    // Removed Encryption Toggle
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
  action?: 'logout' | 'sync' | 'refresh_data' | string; // Removed 'encryption_toggle'
}
