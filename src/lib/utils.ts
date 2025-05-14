
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import * as Papa from 'papaparse';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

let idCounter = 0;
export function generateId(prefix: string): string {
  idCounter = (idCounter + 1) % Number.MAX_SAFE_INTEGER; // Increment and wrap around
  return `${prefix}-${Date.now()}-${idCounter}-${Math.random().toString(36).substring(2, 9)}`;
}

export function exportDataToCSV(data: Record<string, any>[], filename: string): void {
  if (!Array.isArray(data)) {
    console.error("Data provided to exportDataToCSV is not an array. Data:", data);
    // Consider re-throwing or returning a status to the caller to show a toast
    return;
  }

  if (data.length === 0) {
    console.warn("No data provided for CSV export (empty array).");
    // Caller should handle this and potentially show a toast.
    return;
  }

  // Ensure all items in the array are suitable for Papa.unparse (objects or arrays)
  if (!data.every(item => typeof item === 'object' && item !== null)) {
    console.error("Data provided to exportDataToCSV contains non-object/non-array elements. Data Sample:", data.slice(0, 5));
    // Consider re-throwing or returning a status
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
      // Consider re-throwing or returning a status
    }
  } catch (error) {
    // This is where the "Data is not an array" error from PapaParse would be caught if `data` was malformed
    // despite the initial Array.isArray check.
    console.error("Error generating CSV with Papa.unparse:", error, "Input data sample (first 2 rows):", JSON.stringify(data.slice(0,2)));
    // Consider re-throwing or returning a status
  }
}


// --- Mock Encryption/Decryption for LocalStorage ---
// IMPORTANT DISCLAIMER:
// These functions provide basic obfuscation and are NOT cryptographically secure.
// They are intended for demonstration purposes only.
// !!! DO NOT USE THIS FOR SENSITIVE DATA IN PRODUCTION !!!
// For robust data protection, prioritize server-side encryption and secure key management.

const MOCK_ENCRYPTION_KEY = "SchoolFlowDemoKey"; // Example key - NOT FOR PRODUCTION

// Helper to convert a string to a Uint8Array
function stringToUint8Array(str: string): Uint8Array {
  const encoder = new TextEncoder();
  return encoder.encode(str);
}

// Helper to convert a Uint8Array to a string
function uint8ArrayToString(arr: Uint8Array): string {
  const decoder = new TextDecoder();
  return decoder.decode(arr);
}


export function mockEncrypt(text: string): string {
  if (typeof window === 'undefined' || !text) return text;
  try {
    const textBytes = stringToUint8Array(text);
    const keyBytes = stringToUint8Array(MOCK_ENCRYPTION_KEY);
    const xorResultBytes = new Uint8Array(textBytes.length);

    for (let i = 0; i < textBytes.length; i++) {
      xorResultBytes[i] = textBytes[i] ^ keyBytes[i % keyBytes.length];
    }
    
    // Convert Uint8Array to a binary string for btoa
    let binaryString = '';
    xorResultBytes.forEach((byte) => {
      binaryString += String.fromCharCode(byte);
    });
    
    return btoa(binaryString);
  } catch (e) {
    console.error("Mock encryption failed:", e);
    return text; // Fallback: return original text
  }
}

export function mockDecrypt(cipherText: string): string {
  if (typeof window === 'undefined' || !cipherText) return cipherText;
  try {
    // Attempt to decode from Base64 first. If it's not Base64, it might be plain text or already decrypted.
    let binaryString = '';
    try {
      binaryString = atob(cipherText);
    } catch (e) {
      // If atob fails, assume it's not Base64 encoded (possibly already plain text)
      // console.warn("atob failed during mockDecrypt, assuming data is not base64 encoded or already plain text.", cipherText.substring(0,100));
      return cipherText;
    }
    
    const xorResultBytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      xorResultBytes[i] = binaryString.charCodeAt(i);
    }

    const keyBytes = stringToUint8Array(MOCK_ENCRYPTION_KEY);
    const originalTextBytes = new Uint8Array(xorResultBytes.length);

    for (let i = 0; i < xorResultBytes.length; i++) {
      originalTextBytes[i] = xorResultBytes[i] ^ keyBytes[i % keyBytes.length];
    }
    
    return uint8ArrayToString(originalTextBytes);
  } catch (e) {
    // This catch block handles errors during the XOR decryption process or Uint8ArrayToString conversion.
    // console.warn("Mock decryption process failed after base64 decoding, returning original input.", e, cipherText.substring(0,100));
    return cipherText; 
  }
}

