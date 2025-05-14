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

// --- Mock Encryption/Decryption for LocalStorage ---
// IMPORTANT DISCLAIMER:
// The following functions provide a very basic "obfuscation" and are NOT
// cryptographically secure. They are intended for demonstration purposes only
// to illustrate where encryption/decryption logic would be placed if
// client-side encryption of localStorage data were a strict requirement.
//
// !!! DO NOT USE THIS FOR SENSITIVE DATA IN PRODUCTION !!!
//
// True client-side encryption with keys managed solely on the client has
// inherent security limitations. For robust data protection and GDPR compliance
// involving sensitive personal data, prioritize server-side encryption,
// secure key management, and appropriate access controls. Consult with
// security professionals for production systems.

const MOCK_ENCRYPTION_KEY = "SchoolFlowDemoKey"; // Example key - NOT FOR PRODUCTION

export function mockEncrypt(text: string): string {
  if (typeof window === 'undefined' || !text) return text; 
  try {
    let xorResult = '';
    for (let i = 0; i < text.length; i++) {
      xorResult += String.fromCharCode(text.charCodeAt(i) ^ MOCK_ENCRYPTION_KEY.charCodeAt(i % MOCK_ENCRYPTION_KEY.length));
    }
    // Prepare for btoa: encode to UTF-8 percent-encoding, then unescape to get a single-byte string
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
    // Convert back from single-byte string to UTF-8 percent-encoded string, then decode
    const utf8Encoded = escape(singleByteString); 
    const xorResult = decodeURIComponent(utf8Encoded);

    let originalText = '';
    for (let i = 0; i < xorResult.length; i++) {
      originalText += String.fromCharCode(xorResult.charCodeAt(i) ^ MOCK_ENCRYPTION_KEY.charCodeAt(i % MOCK_ENCRYPTION_KEY.length));
    }
    return originalText;
  } catch (e) {
    console.error("Mock decryption failed. This could be due to attempting to decrypt unencrypted legacy data or a true error:", e);
    return cipherText; 
  }
}
