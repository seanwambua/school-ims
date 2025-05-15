
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import * as Papa from 'papaparse';
import { format, isValid, parseISO } from "date-fns";
import { getEncryptionStatus, ENCRYPTION_PREFIX } from './localStorageEncryptionService';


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
    return;
  }

  if (data.length === 0) {
    // console.warn("No data provided for CSV export (empty array)."); // Allow exporting empty file if headers are desired
    // return;
  }

  // Ensure all items are objects, or handle primitives gracefully by wrapping them
  const processedData = data.map(item => (typeof item === 'object' && item !== null) ? item : { value: item });


  try {
    const csv = Papa.unparse(processedData);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) { 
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
    console.error("Error generating CSV with Papa.unparse:", error, "Input data sample (first 2 rows):", JSON.stringify(processedData.slice(0,2)));
  }
}

export function downloadTextFile(content: string, filename: string, contentType: string = 'text/plain;charset=utf-8;'): void {
  if (typeof window === 'undefined') {
    console.error("File download can only be initiated on the client-side.");
    return;
  }
  const blob = new Blob([content], { type: contentType });
  const link = document.createElement('a');
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } else {
    console.error("Browser does not support automatic file download.");
  }
}


// --- Mock Encryption/Decryption for LocalStorage ---
// IMPORTANT DISCLAIMER:
// These functions provide basic obfuscation and are NOT cryptographically secure.
// They are intended for demonstration purposes only.
// !!! DO NOT USE THIS FOR SENSITIVE DATA IN PRODUCTION !!!
// For robust data protection, prioritize server-side encryption and secure key management.

const MOCK_ENCRYPTION_KEY = "SchoolFlowDemoKey"; 

// Helper to convert a string to a Uint8Array (UTF-8 encoded)
function stringToUint8Array(str: string): Uint8Array {
  const encoder = new TextEncoder();
  return encoder.encode(str);
}

// Helper to convert a Uint8Array (UTF-8 encoded) to a string
function uint8ArrayToString(arr: Uint8Array): string {
  const decoder = new TextDecoder();
  return decoder.decode(arr);
}

// Helper to convert Uint8Array to a "binary string" suitable for btoa
function uint8ArrayToBinaryString(arr: Uint8Array): string {
  let binary = '';
  arr.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return binary;
}

// Helper to convert a "binary string" (from atob) back to Uint8Array
function binaryStringToUint8Array(binaryStr: string): Uint8Array {
  const len = binaryStr.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  return bytes;
}


export function mockEncrypt(text: string): string {
  if (typeof window === 'undefined' || !text) return text;
  try {
    const textBytes = stringToUint8Array(text); // Handles UTF-8
    const keyBytes = stringToUint8Array(MOCK_ENCRYPTION_KEY);
    const xorResultBytes = new Uint8Array(textBytes.length);

    for (let i = 0; i < textBytes.length; i++) {
      xorResultBytes[i] = textBytes[i] ^ keyBytes[i % keyBytes.length];
    }
    
    const binaryString = uint8ArrayToBinaryString(xorResultBytes);
    return btoa(binaryString);
  } catch (e) {
    console.error("Mock encryption failed:", e);
    return text; 
  }
}

export function mockDecrypt(cipherTextBase64: string): string {
  if (typeof window === 'undefined' || !cipherTextBase64) return cipherTextBase64;
  try {
    const binaryString = atob(cipherTextBase64);
    const xorResultBytes = binaryStringToUint8Array(binaryString);

    const keyBytes = stringToUint8Array(MOCK_ENCRYPTION_KEY);
    const originalTextBytes = new Uint8Array(xorResultBytes.length);

    for (let i = 0; i < xorResultBytes.length; i++) {
      originalTextBytes[i] = xorResultBytes[i] ^ keyBytes[i % keyBytes.length];
    }
    
    return uint8ArrayToString(originalTextBytes); // Decodes from UTF-8
  } catch (e) {
    return cipherTextBase64; 
  }
}

export const safeFormatDate = (dateInput: Date | string | undefined, dateFormat: string = 'yyyy-MM-dd'): string => {
  if (!dateInput) return '';
  let dateObj: Date;
  if (typeof dateInput === 'string') {
    dateObj = parseISO(dateInput); 
    if (!isValid(dateObj)) { 
      dateObj = new Date(dateInput);
    }
  } else {
    dateObj = dateInput;
  }

  return isValid(dateObj) ? format(dateObj, dateFormat) : '';
};

// Helper function to get display value (decrypt if needed)
export function getDisplayValue(value: string | undefined | null): string {
    if (typeof value !== 'string' || !value) {
        return value || '';
    }
    const encryptionStatus = getEncryptionStatus();
    if (encryptionStatus === 'encrypted' && value.startsWith(ENCRYPTION_PREFIX)) {
        try {
            return mockDecrypt(value.substring(ENCRYPTION_PREFIX.length));
        } catch (e) {
            console.warn("Failed to decrypt value for display:", value, e);
            return value; // Or return a placeholder like "[Encrypted Data]"
        }
    }
    return value;
}

// Helper function to prepare value for storage (encrypt if needed)
export function prepareValueForStorage(plainValue: string | undefined | null): string | undefined {
    if (plainValue === undefined || plainValue === null || plainValue === '') return undefined; // Keep empty or undefined as is
    const valueStr = String(plainValue);
    const encryptionStatus = getEncryptionStatus();
    if (encryptionStatus === 'encrypted') {
        // Avoid double encryption
        if (valueStr.startsWith(ENCRYPTION_PREFIX)) return valueStr;
        return ENCRYPTION_PREFIX + mockEncrypt(valueStr);
    }
    return valueStr;
}

// Helper for optional fields that could be string or undefined
export function prepareOptionalValueForStorage(plainValue: string | undefined | null): string | undefined {
    if (plainValue === undefined || plainValue === null || String(plainValue).trim() === '') {
        return undefined;
    }
    return prepareValueForStorage(String(plainValue));
}
