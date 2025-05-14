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
    }
  } catch (error) {
    console.error("Error generating CSV:", error);
  }
}

// --- Mock Encryption/Decryption for LocalStorage ---
// IMPORTANT DISCLAIMER:
// These functions provide basic obfuscation and are NOT cryptographically secure.
// They are intended for demonstration purposes only.
// !!! DO NOT USE THIS FOR SENSITIVE DATA IN PRODUCTION !!!
// For robust data protection, prioritize server-side encryption and secure key management.

const MOCK_ENCRYPTION_KEY = "SchoolFlowDemoKey"; // Example key - NOT FOR PRODUCTION

export function mockEncrypt(text: string): string {
  if (typeof window === 'undefined' || !text) return text; 
  try {
    let xorResult = '';
    for (let i = 0; i < text.length; i++) {
      xorResult += String.fromCharCode(text.charCodeAt(i) ^ MOCK_ENCRYPTION_KEY.charCodeAt(i % MOCK_ENCRYPTION_KEY.length));
    }
    const utf8Encoded = encodeURIComponent(xorResult);
    const singleByteString = unescape(utf8Encoded); 
    return btoa(singleByteString);
  } catch (e) {
    console.error("Mock encryption failed:", e);
    return text; // Fallback: return original text
  }
}

export function mockDecrypt(cipherText: string): string {
  if (typeof window === 'undefined' || !cipherText) return cipherText;
  try {
    const singleByteString = atob(cipherText); 
    const utf8Encoded = escape(singleByteString); 
    const xorResult = decodeURIComponent(utf8Encoded);
    let originalText = '';
    for (let i = 0; i < xorResult.length; i++) {
      originalText += String.fromCharCode(xorResult.charCodeAt(i) ^ MOCK_ENCRYPTION_KEY.charCodeAt(i % MOCK_ENCRYPTION_KEY.length));
    }
    return originalText;
  } catch (e) {
    // console.warn("Mock decryption failed, returning original input. This may be expected for unencrypted legacy data or if the data wasn't encrypted by mockEncrypt.", e);
    return cipherText; 
  }
}
