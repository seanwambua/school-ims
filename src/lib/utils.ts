
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import * as Papa from 'papaparse';
import { format, isValid, parseISO } from "date-fns";
import { ENCRYPTION_PREFIX } from './localStorageEncryptionService'; // ENCRYPTION_PREFIX is already exported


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
    // Allow exporting empty file if headers are desired
  }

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


const MOCK_ENCRYPTION_KEY = "SchoolFlowDemoKey"; 

function stringToUint8Array(str: string): Uint8Array {
  const encoder = new TextEncoder();
  return encoder.encode(str);
}

function uint8ArrayToString(arr: Uint8Array): string {
  const decoder = new TextDecoder();
  return decoder.decode(arr);
}

function uint8ArrayToBinaryString(arr: Uint8Array): string {
  let binary = '';
  arr.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return binary;
}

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
    const textBytes = stringToUint8Array(text); 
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

export function mockDecrypt(cipherTextBase64: string): string | null {
  if (typeof window === 'undefined' || !cipherTextBase64) return cipherTextBase64;
  try {
    const binaryString = atob(cipherTextBase64);
    const xorResultBytes = binaryStringToUint8Array(binaryString);

    const keyBytes = stringToUint8Array(MOCK_ENCRYPTION_KEY);
    const originalTextBytes = new Uint8Array(xorResultBytes.length);

    for (let i = 0; i < xorResultBytes.length; i++) {
      originalTextBytes[i] = xorResultBytes[i] ^ keyBytes[i % keyBytes.length];
    }
    
    return uint8ArrayToString(originalTextBytes); 
  } catch (e) {
    console.error("Mock decryption failed for input:", cipherTextBase64, e);
    return null; 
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

export function getDisplayValue(value: string | undefined | null): string {
    if (typeof value !== 'string' || !value) {
        return ''; // Default to empty string for falsy inputs (null, undefined, empty string)
    }
    if (value.startsWith(ENCRYPTION_PREFIX)) {
        const encryptedPart = value.substring(ENCRYPTION_PREFIX.length);
        const decrypted = mockDecrypt(encryptedPart);
        if (decrypted === null) {
            // Decryption failed
            console.warn(`Failed to decrypt value: ${value}. Displaying placeholder.`);
            return "[Decryption Error]"; 
        }
        return decrypted;
    }
    return value; // Not prefixed, return as is
}

export function prepareValueForStorage(plainValue: string | undefined | null): string | undefined {
    if (plainValue === undefined || plainValue === null || String(plainValue).trim() === '') return undefined;
    const valueStr = String(plainValue).trim();
    if (typeof window !== 'undefined' && window.localStorage.getItem('localStorageEncryptionStatus') === 'encrypted') {
        if (valueStr.startsWith(ENCRYPTION_PREFIX)) return valueStr; // Avoid double encryption
        return ENCRYPTION_PREFIX + mockEncrypt(valueStr);
    }
    return valueStr;
}

export function prepareOptionalValueForStorage(plainValue: string | undefined | null): string | undefined {
    if (plainValue === undefined || plainValue === null || String(plainValue).trim() === '') {
        return undefined;
    }
    return prepareValueForStorage(String(plainValue));
}

