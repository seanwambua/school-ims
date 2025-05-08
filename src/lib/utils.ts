import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

// Removed calculatePurchaseOrderTotal as unitPrice is no longer part of PurchaseOrderItem
// export function calculatePurchaseOrderTotal(items: { quantity: number; unitPrice?: number }[]): number {
//   return items.reduce((sum, item) => {
//     const price = item.unitPrice ?? 0;
//     const quantity = item.quantity ?? 0;
//     return sum + (price * quantity);
//   }, 0);
// }
