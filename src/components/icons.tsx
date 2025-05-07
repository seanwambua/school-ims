

import {
  LucideProps,
  Package, // Example inventory icon
  PanelLeft, // Icon for sidebar trigger
  LayoutDashboard,
  FileText,
  Truck,
  BarChart,
  Settings,
  ShoppingCart, // Added ShoppingCart
  // ListChecks, // ListChecks icon removed
  // Add other icons from lucide-react as needed
} from "lucide-react";

// Placeholder Logo SVG - Replace with actual logo
const Logo = (props: LucideProps) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <path d="M6 9V2h12v7" />
    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
    <path d="M6 14h12v8H6z" />
  </svg>
);


export const Icons = {
  logo: Logo,
  inventory: Package,
  panelLeft: PanelLeft,
  dashboard: LayoutDashboard,
  requisitions: FileText,
  issuance: Truck,
  purchaseOrders: ShoppingCart, // Updated icon
  reports: BarChart,
  settings: Settings,
  // auditLog: ListChecks, // Audit Log icon mapping removed
  // Add other icon mappings here
};

export type Icon = keyof typeof Icons;
