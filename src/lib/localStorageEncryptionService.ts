
'use client'; // This service interacts with localStorage, so it's client-side.

import { mockEncrypt, mockDecrypt } from '@/lib/utils';

const ZUSTAND_STORE_KEYS = [
  'inventory-storage',
  'settings-storage',
  'requisition-storage',
  'fulfillment-storage',
  'po-storage',
  'audit-log-storage', // Ensure audit log is also covered if it gets persisted
];

const ENCRYPTION_STATUS_KEY = 'localStorageEncryptionStatus';
const ENCRYPTION_PREFIX = 'enc::'; // Prefix for encrypted data

export type EncryptionStatus = 'encrypted' | 'decrypted' | 'unknown';
export type ProgressCallback = (progress: number) => void;


export function getEncryptionStatus(): EncryptionStatus {
  if (typeof window === 'undefined') {
    return 'unknown'; 
  }
  const status = localStorage.getItem(ENCRYPTION_STATUS_KEY);
  if (status === 'encrypted') {
    return 'encrypted';
  }
  return 'decrypted'; 
}

export function encryptAllStoreData(progressCallback?: ProgressCallback): { success: boolean; message: string } {
  if (typeof window === 'undefined') {
    return { success: false, message: "Encryption can only be done on the client." };
  }
  try {
    let encryptedSomething = false;
    let errors: string[] = [];

    ZUSTAND_STORE_KEYS.forEach((key, index) => {
      const rawData = localStorage.getItem(key);
      if (rawData) {
        if (!rawData.startsWith(ENCRYPTION_PREFIX)) {
          try {
            JSON.parse(rawData); // Validate JSON before encrypting
            localStorage.setItem(key, ENCRYPTION_PREFIX + mockEncrypt(rawData));
            encryptedSomething = true;
          } catch (parseError) {
            const errorMessage = `Skipping encryption for key "${key}": not valid JSON or already encrypted without prefix.`;
            console.warn(errorMessage, `Data (first 100 chars): ${rawData.substring(0, 100)}`);
            errors.push(errorMessage);
          }
        } else {
          // console.warn(`Skipping encryption for key "${key}" as it appears to be already encrypted (has prefix).`);
        }
      }
      if (progressCallback) {
        progressCallback(Math.round(((index + 1) / ZUSTAND_STORE_KEYS.length) * 100));
      }
    });

    if (encryptedSomething || getEncryptionStatus() !== 'encrypted') {
      localStorage.setItem(ENCRYPTION_STATUS_KEY, 'encrypted');
    }
    
    if (errors.length > 0) {
        return { success: false, message: `Encryption process completed with errors: ${errors.join('; ')}` };
    }
    return { success: true, message: "Store data encryption process complete. Please reload the page for changes to take full effect." };
  } catch (error) {
    console.error("Error encrypting localStorage data:", error);
    return { success: false, message: `Encryption failed: ${(error as Error).message}` };
  }
}

export function decryptAllStoreData(progressCallback?: ProgressCallback): { success: boolean; message: string } {
  if (typeof window === 'undefined') {
     return { success: false, message: "Decryption can only be done on the client." };
  }
  try {
    let decryptedSomething = false;
    let errors: string[] = [];

    ZUSTAND_STORE_KEYS.forEach((key, index) => {
      const storedData = localStorage.getItem(key);
      if (storedData && storedData.startsWith(ENCRYPTION_PREFIX)) {
        try {
            const encryptedPart = storedData.substring(ENCRYPTION_PREFIX.length);
            const decryptedData = mockDecrypt(encryptedPart);
            // Attempt to parse to ensure it's valid JSON after decryption
            JSON.parse(decryptedData); 
            localStorage.setItem(key, decryptedData);
            decryptedSomething = true;
        } catch (decryptError) {
            const errorMessage = `Skipping decryption for key "${key}": failed to decrypt or parse decrypted data.`;
            console.warn(errorMessage, `Data (first 100 chars): ${storedData.substring(0, 100)}`, decryptError);
            errors.push(errorMessage);
        }
      } else if (storedData) {
        // console.warn(`Skipping decryption for key "${key}" as it does not appear to be encrypted with our prefix.`);
      }
      if (progressCallback) {
        progressCallback(Math.round(((index + 1) / ZUSTAND_STORE_KEYS.length) * 100));
      }
    });
    
    if (decryptedSomething || getEncryptionStatus() === 'encrypted') {
        localStorage.setItem(ENCRYPTION_STATUS_KEY, 'decrypted');
    }

    if (errors.length > 0) {
        return { success: false, message: `Decryption process completed with errors: ${errors.join('; ')}` };
    }
    return { success: true, message: "Store data decryption process complete. Please reload the page for changes to take full effect." };
  } catch (error) {
    console.error("Error decrypting localStorage data:", error);
    return { success: false, message: `Decryption failed: ${(error as Error).message}` };
  }
}
