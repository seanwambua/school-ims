
'use client'; // This service interacts with localStorage, so it's client-side.

import { mockEncrypt, mockDecrypt } from '@/lib/utils';

export const ZUSTAND_STORE_KEYS = [ // Exporting this
  'inventory-storage',
  'settings-storage',
  'requisition-storage',
  'fulfillment-storage',
  'po-storage',
  'audit-log-storage', // Re-added as it's persisted now
];

const ENCRYPTION_STATUS_KEY = 'localStorageEncryptionStatus';
export const ENCRYPTION_PREFIX = 'enc::';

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
  // This function is now a no-op as encryption has been removed.
  // It will just set the status to 'decrypted'.
  console.warn("encryptAllStoreData called, but encryption is disabled. Setting status to decrypted.");
  localStorage.setItem(ENCRYPTION_STATUS_KEY, 'decrypted');
   if (progressCallback) {
    ZUSTAND_STORE_KEYS.forEach((_, index) => {
        progressCallback(Math.round(((index + 1) / ZUSTAND_STORE_KEYS.length) * 100));
    });
  }
  return { success: true, message: "Encryption is disabled. Storage remains decrypted." };
}

export function decryptAllStoreData(progressCallback?: ProgressCallback): { success: boolean; message: string } {
  if (typeof window === 'undefined') {
     return { success: false, message: "Decryption can only be done on the client." };
  }
  // This function is now a no-op.
  console.warn("decryptAllStoreData called, but encryption is disabled.");
  localStorage.setItem(ENCRYPTION_STATUS_KEY, 'decrypted');
  if (progressCallback) {
    ZUSTAND_STORE_KEYS.forEach((_, index) => {
        progressCallback(Math.round(((index + 1) / ZUSTAND_STORE_KEYS.length) * 100));
    });
  }
  return { success: true, message: "Encryption is disabled. Storage is already decrypted." };
}
