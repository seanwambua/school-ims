import type { NavItem } from '@/lib/types/nav';

export type SiteConfig = typeof siteConfig;

export const siteConfig = {
  name: 'SchoolFlow Inventory',
  description: 'Streamline school inventory management, requisitions, and purchase orders.',
  mainNav: [
    {
      title: 'Dashboard',
      href: '/',
    },
    {
      title: 'Inventory',
      href: '/inventory',
    },
    {
      title: 'Requisitions',
      href: '/requisitions',
    },
    {
      title: 'Issuance',
      href: '/issuance',
    },
    {
        title: 'Purchase Orders',
        href: '/purchase-orders',
    },
    {
      title: 'Reports',
      href: '/reports',
    },
    {
      title: 'Settings',
      href: '/settings', // For managing items, staff, grades etc.
    },
  ] satisfies NavItem[],
  links: {
    // Add external links if needed, e.g., github, docs
  },
};
