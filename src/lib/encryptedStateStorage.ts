
'use client';

import type { StateStorage } from 'zustand/middleware';

// This StateStorage adapter now uses localStorage directly,
// bypassing any encryption/decryption logic.
export const plainLocalStorage: StateStorage = {
  getItem: (name: string): string | null | Promise<string | null> => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(name);
  },
  setItem: (name: string, value: string): void | Promise<void> => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(name, value);
  },
  removeItem: (name: string): void | Promise<void> => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(name);
  },
};

// Keeping the old name for now to minimize changes in store configurations,
// but it effectively points to plainLocalStorage.
export const encryptedLocalStorage: StateStorage = plainLocalStorage;
