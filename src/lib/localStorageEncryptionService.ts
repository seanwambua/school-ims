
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
const ENCRYPTION_PREFIX = 'enc::'; // Prefix for encrypted data

export type EncryptionStatus = 'encrypted' | 'decrypted' | 'unknown';

export function getEncryptionStatus(): EncryptionStatus {
  if (typeof window === 'undefined') {
    return 'unknown'; // Cannot determine status on server
  }
  const status = localStorage.getItem(ENCRYPTION_STATUS_KEY);
  if (status === 'encrypted') {
    return 'encrypted';
  }
  // If no status, or status is 'decrypted', or any other value, treat as decrypted.
  // This ensures that if the status key is missing (e.g., first load), it defaults to decrypted.
  return 'decrypted'; 
}

export function encryptAllStoreData(): { success: boolean; message: string } {
  if (typeof window === 'undefined') {
    return { success: false, message: "Encryption can only be done on the client." };
  }
  try {
    let encryptedSomething = false;
    ZUSTAND_STORE_KEYS.forEach(key => {
      const rawData = localStorage.getItem(key);
      if (rawData) {
        if (!rawData.startsWith(ENCRYPTION_PREFIX)) {
          try {
            // Ensure it's parseable JSON before encrypting to avoid encrypting corrupted data.
            // This is a basic check. The store's own deserialization handles more complex validation.
            JSON.parse(rawData); 
            localStorage.setItem(key, ENCRYPTION_PREFIX + mockEncrypt(rawData));
            encryptedSomething = true;
          } catch (parseError) {
            console.warn(`Skipping encryption for key "${key}" as it's not valid JSON or already encrypted without prefix. Data (first 100 chars): ${rawData.substring(0, 100)}`);
          }
        } else {
          console.warn(`Skipping encryption for key "${key}" as it appears to be already encrypted (has prefix).`);
        }
      }
    });
    if (encryptedSomething || getEncryptionStatus() !== 'encrypted') { // Update status only if something changed or it wasn't already set to encrypted
        localStorage.setItem(ENCRYPTION_STATUS_KEY, 'encrypted');
    }
    return { success: true, message: "Store data encryption process complete. Please reload the page for changes to take full effect." };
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
    let decryptedSomething = false;
    ZUSTAND_STORE_KEYS.forEach(key => {
      const storedData = localStorage.getItem(key);
      if (storedData && storedData.startsWith(ENCRYPTION_PREFIX)) {
        const encryptedPart = storedData.substring(ENCRYPTION_PREFIX.length);
        const decryptedData = mockDecrypt(encryptedPart);
        // No need to JSON.parse here, Zustand's deserialize will handle it.
        localStorage.setItem(key, decryptedData);
        decryptedSomething = true;
      } else if (storedData) {
        // If data exists but doesn't have the prefix, assume it's already decrypted or managed externally.
        console.warn(`Skipping decryption for key "${key}" as it does not appear to be encrypted with our prefix.`);
      }
    });
    
    // Only update status if something was actually decrypted or if current status is 'encrypted'
    if (decryptedSomething || getEncryptionStatus() === 'encrypted') {
        localStorage.setItem(ENCRYPTION_STATUS_KEY, 'decrypted');
    }
    return { success: true, message: "Store data decryption process complete. Please reload the page for changes to take full effect." };
  } catch (error) {
    console.error("Error decrypting localStorage data:", error);
    return { success: false, message: `Decryption failed: ${(error as Error).message}` };
  }
}

// The mockEncrypt and mockDecrypt functions from lib/utils are assumed to be correctly
// handling the binary string conversion for btoa/atob using TextEncoder/TextDecoder.
// The main change here is the prefixing strategy to more reliably manage encryption state.

