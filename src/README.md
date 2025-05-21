
# Firebase Studio

This is a NextJS starter in Firebase Studio.

To get started, take a look at src/app/page.tsx.

## LocalStorage Data
This application primarily uses the browser's `localStorage` for data persistence. Data is managed via Zustand stores.

### Data Encryption (Mock)
A mock encryption layer is available for `localStorage`. This is for demonstration/obfuscation purposes only and **not for securing sensitive production data**.
- You can toggle encryption/decryption for all stored data via the user menu.
- When active, data is "mock" encrypted before being written to `localStorage` and decrypted when read.
- If encryption is toggled, a page reload is typically required for all stores to re-read data in the new format.

### Data Backup & Refresh
- **Backup Local Data**: The "Refresh Data" button in the user menu will first trigger a backup of all current `localStorage` data for the application into a downloadable JSON file.
- **Refresh Data**: After backup, this option re-initializes the Zustand stores, effectively reloading data from `localStorage`. There is no server-side sync implemented by default.

### Data Seeding (No longer applicable as there is no database)
The previous database seeding mechanism (`prisma/seed.ts`) is no longer used as the application now relies on `localStorage`. Initial data, if any, would typically be part of the initial state of the Zustand stores or added through UI interactions.

