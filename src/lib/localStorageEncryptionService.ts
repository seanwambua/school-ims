
'use client'; // This service interacts with localStorage, so it's client-side.

export const ZUSTAND_STORE_KEYS = [
  'inventory-storage',
  'settings-storage',
  'requisition-storage',
  'fulfillment-storage',
  'po-storage',
  'audit-log-storage',
];

const ENCRYPTION_STATUS_KEY = 'localStorageEncryptionStatus';
// ENCRYPTION_PREFIX is no longer used as encryption is removed.
// export const ENCRYPTION_PREFIX = 'enc::'; 

export type EncryptionStatus = 'encrypted' | 'decrypted' | 'unknown';
export type ProgressCallback = (progress: number) => void;


export function getEncryptionStatus(): EncryptionStatus {
  // With encryption removed, always report as decrypted.
  // The status key might still exist from previous versions, so we update it.
  if (typeof window !== 'undefined') {
    localStorage.setItem(ENCRYPTION_STATUS_KEY, 'decrypted');
  }
  return 'decrypted';
}

export function encryptAllStoreData(progressCallback?: ProgressCallback): { success: boolean; message: string } {
  if (typeof window === 'undefined') {
    return { success: false, message: "Operation can only be done on the client." };
  }
  // No-op as encryption is removed.
  console.warn("encryptAllStoreData called, but encryption is disabled. Storage remains decrypted.");
  localStorage.setItem(ENCRYPTION_STATUS_KEY, 'decrypted');
   if (progressCallback) {
    ZUSTAND_STORE_KEYS.forEach((_, index) => {
        progressCallback(Math.round(((index + 1) / ZUSTAND_STORE_KEYS.length) * 100));
    });
  }
  return { success: true, message: "Encryption is disabled. Storage is already decrypted." };
}

export function decryptAllStoreData(progressCallback?: ProgressCallback): { success: boolean; message: string } {
  if (typeof window === 'undefined') {
     return { success: false, message: "Operation can only be done on the client." };
  }
  // No-op as encryption is removed.
  console.warn("decryptAllStoreData called, but encryption is disabled.");
  localStorage.setItem(ENCRYPTION_STATUS_KEY, 'decrypted');
  if (progressCallback) {
    ZUSTAND_STORE_KEYS.forEach((_, index) => {
        progressCallback(Math.round(((index + 1) / ZUSTAND_STORE_KEYS.length) * 100));
    });
  }
  return { success: true, message: "Encryption is disabled. Storage is already decrypted." };
}
