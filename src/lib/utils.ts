
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import * as Papa from 'papaparse';
import { format, isValid, parseISO } from "date-fns";
import { ZUSTAND_STORE_KEYS } from './localStorageEncryptionService'; 

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

let idCounter = 0;
export function generateId(prefix: string): string {
  idCounter = (idCounter + 1) % Number.MAX_SAFE_INTEGER;
  return `${prefix}-${Date.now()}-${idCounter}-${Math.random().toString(36).substring(2, 9)}`;
}

export function exportDataToCSV(data: Record<string, string | number | boolean | null | undefined>[], filename: string): void {
  if (!Array.isArray(data)) {
    console.error("Data provided to exportDataToCSV is not an array. Data:", data);
    return;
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

export function mockEncrypt(text: string): string {
  return text;
}

export function mockDecrypt(cipherText: string): string | null {
  return cipherText;
}

export const safeFormatDate = (dateInput: Date | string | undefined | null, dateFormat: string = 'yyyy-MM-dd'): string => {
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

export const ENCRYPTION_PREFIX = 'enc::';

export function getDisplayValue(value: string | undefined | null): string {
    if (value === undefined || value === null) {
        return '';
    }
    const stringValue = String(value);
    if (stringValue.startsWith(ENCRYPTION_PREFIX)) {
        const encryptedPart = stringValue.substring(ENCRYPTION_PREFIX.length);
        const decrypted = mockDecrypt(encryptedPart); 
        if (decrypted === null) {
            console.warn(`Simulated decryption failed for value: ${stringValue}. Displaying as is.`);
            return stringValue; 
        }
        return decrypted;
    }
    return stringValue;
}

export function prepareValueForStorage(plainValue: string | undefined | null): string | undefined {
    if (plainValue === undefined || plainValue === null) return undefined;
    const valueStr = String(plainValue).trim();
    return valueStr === '' ? undefined : valueStr;
}

export function prepareOptionalValueForStorage(plainValue: string | undefined | null): string | undefined | null {
    if (plainValue === undefined || plainValue === null || String(plainValue).trim() === '') {
        return null; 
    }
    return String(plainValue).trim();
}

export function backupAllStoreData(): void {
  if (typeof window === 'undefined') {
    console.error("Backup can only be initiated on the client-side.");
    return;
  }
  try {
    const backupData: Record<string, string | null> = {};
    ZUSTAND_STORE_KEYS.forEach(key => {
      backupData[key] = localStorage.getItem(key);
    });

    const jsonString = JSON.stringify(backupData, null, 2);
    const now = new Date();
    const dateString = now.toISOString().split('T')[0];
    const timeString = now.toTimeString().split(' ')[0].replace(/:/g, '-');
    const filename = `schoolflow-backup-${dateString}_${timeString}.json`;

    downloadTextFile(jsonString, filename, 'application/json');
    console.log("LocalStorage data backup initiated. Filename:", filename);
  } catch (error) {
    console.error("Error during localStorage backup:", error);
  }
}
