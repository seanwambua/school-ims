
'use client';

import type { StateStorage } from 'zustand/middleware';
import {
  getEncryptionStatus,
  ENCRYPTION_PREFIX,
} from './localStorageEncryptionService';
import { mockEncrypt, mockDecrypt } from '@/lib/utils'; // Corrected import path

export const encryptedLocalStorage: StateStorage = {
  getItem: (name: string): string | null | Promise<string | null> => {
    if (typeof window === 'undefined') return null;
    const rawValue = localStorage.getItem(name);
    if (!rawValue) {
      return null;
    }

    const encryptionEnabled = getEncryptionStatus() === 'encrypted';

    if (rawValue.startsWith(ENCRYPTION_PREFIX)) {
      const encryptedData = rawValue.substring(ENCRYPTION_PREFIX.length);
      const decryptedValue = mockDecrypt(encryptedData);
      if (decryptedValue === null) {
        console.warn(`Failed to decrypt localStorage item: ${name}. Returning as is.`);
        // It might be better to return null or the raw prefixed value
        // if strict decryption is required and failure means data corruption.
        // For now, returning the raw prefixed value might allow manual recovery/inspection.
        return rawValue; 
      }
      if (!encryptionEnabled) {
        console.warn(`Item "${name}" was encrypted but store is in decrypted state. Data was decrypted.`);
      }
      return decryptedValue;
    } else {
      // Raw value does not have prefix
      if (encryptionEnabled) {
        console.warn(`Item "${name}" is not encrypted but store is in encrypted state. Returning raw value. This might be unmigrated data or an error.`);
      }
      return rawValue;
    }
  },
  setItem: (name: string, value: string): void | Promise<void> => {
    if (typeof window === 'undefined') return;
    // `value` is already JSON.stringified by createJSONStorage
    if (getEncryptionStatus() === 'encrypted') {
      // Ensure we don't double-encrypt if the value somehow already has the prefix
      // (though createJSONStorage should provide a plain JSON string here)
      const valueToEncrypt = value.startsWith(ENCRYPTION_PREFIX)
        ? value.substring(ENCRYPTION_PREFIX.length) // This case should ideally not happen if store provides plain JSON
        : value;
      const encryptedValue = mockEncrypt(valueToEncrypt);
      if (encryptedValue === valueToEncrypt && valueToEncrypt !== "") { // Encryption failed or input was empty
          console.warn(`Encryption for key "${name}" did not change the value. Storing as is. This could indicate an issue or empty string.`);
          localStorage.setItem(name, ENCRYPTION_PREFIX + valueToEncrypt); // Store with prefix even if "encryption" didn't change it for empty strings
      } else {
          localStorage.setItem(name, ENCRYPTION_PREFIX + encryptedValue);
      }
    } else {
      // If the value somehow has the prefix but we're in decrypted mode, store it decrypted.
      if (value.startsWith(ENCRYPTION_PREFIX)) {
        const decryptedValue = mockDecrypt(value.substring(ENCRYPTION_PREFIX.length));
        if (decryptedValue !== null) {
          localStorage.setItem(name, decryptedValue);
        } else {
          console.error(`Failed to decrypt value for key "${name}" before saving in decrypted mode. Storing raw prefixed value.`);
          localStorage.setItem(name, value); // Fallback to storing as-is if decryption fails
        }
      } else {
        localStorage.setItem(name, value);
      }
    }
  },
  removeItem: (name: string): void | Promise<void> => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(name);
  },
};
