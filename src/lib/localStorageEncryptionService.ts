
'use client'; // This service interacts with localStorage, so it's client-side.

import { mockEncrypt, mockDecrypt } from '@/lib/utils';

const ZUSTAND_STORE_KEYS = [
  'inventory-storage',
  'settings-storage',
  'requisition-storage',
  'fulfillment-storage',
  'po-storage',
  // Add other Zustand store keys here if they use persist
];

const ENCRYPTION_STATUS_KEY = 'localStorageEncryptionStatus';

export type EncryptionStatus = 'encrypted' | 'decrypted' | 'unknown';

export function getEncryptionStatus(): EncryptionStatus {
  if (typeof window === 'undefined') {
    return 'unknown'; // Cannot determine status on server
  }
  const status = localStorage.getItem(ENCRYPTION_STATUS_KEY);
  if (status === 'encrypted') {
    return 'encrypted';
  }
  return 'decrypted'; // Default to decrypted if no status or invalid status
}

export function encryptAllStoreData(): { success: boolean; message: string } {
  if (typeof window === 'undefined') {
    return { success: false, message: "Encryption can only be done on the client." };
  }
  try {
    ZUSTAND_STORE_KEYS.forEach(key => {
      const rawJSON = localStorage.getItem(key);
      if (rawJSON) {
        // Check if already encrypted by looking for common JSON start/end characters
        // This is a basic check, not foolproof.
        const isLikelyPlainTextJson = (rawJSON.startsWith('{') && rawJSON.endsWith('}')) || (rawJSON.startsWith('[') && rawJSON.endsWith(']'));
        if(isLikelyPlainTextJson) {
            localStorage.setItem(key, mockEncrypt(rawJSON));
        } else {
            console.warn(`Skipping encryption for key "${key}" as it does not appear to be plain JSON. It might already be encrypted or in an unexpected format.`);
        }
      }
    });
    localStorage.setItem(ENCRYPTION_STATUS_KEY, 'encrypted');
    return { success: true, message: "All store data in localStorage has been encrypted. Please reload the page." };
  } catch (error) {
    console.error("Error encrypting localStorage data:", error);
    return { success: false, message: `Encryption failed: ${(error as Error).message}` };
  }
}

export function decryptAllStoreData(): { success: boolean; message: string } {
  if (typeof window === 'undefined') {
     return { success: false, message: "Decryption can only be done on the client." };
  }
  try {
    ZUSTAND_STORE_KEYS.forEach(key => {
      const encryptedData = localStorage.getItem(key);
      if (encryptedData) {
        // Attempt decryption. If it fails and returns the original, it might have been plain text already.
        const decryptedData = mockDecrypt(encryptedData);
        localStorage.setItem(key, decryptedData);
      }
    });
    localStorage.setItem(ENCRYPTION_STATUS_KEY, 'decrypted');
    return { success: true, message: "All store data in localStorage has been decrypted. Please reload the page." };
  } catch (error) {
    console.error("Error decrypting localStorage data:", error);
    return { success: false, message: `Decryption failed: ${(error as Error).message}` };
  }
}
