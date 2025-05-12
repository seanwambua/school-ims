import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import * as Papa from 'papaparse';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

export function exportDataToCSV(data: Record<string, any>[], filename: string): void {
  if (!data || data.length === 0) {
    console.error("No data provided for CSV export.");
    return;
  }

  try {
    const csv = Papa.unparse(data);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) { // Feature detection
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } else {
      console.error("Browser does not support automatic CSV download.");
      // Optionally, display CSV content in a new tab or alert user to copy.
    }
  } catch (error) {
    console.error("Error generating CSV:", error);
    // Handle error, e.g., show a toast notification to the user.
  }
}


// Removed calculatePurchaseOrderTotal as unitPrice is no longer part of PurchaseOrderItem
// export function calculatePurchaseOrderTotal(items: { quantity: number; unitPrice?: number }[]): number {
//   return items.reduce((sum, item) => {
//     const price = item.unitPrice ?? 0;
//     const quantity = item.quantity ?? 0;
//     return sum + (price * quantity);
//   }, 0);
// }
