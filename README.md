
# Firebase Studio

This is a NextJS starter in Firebase Studio.

To get started, take a look at src/app/page.tsx.

## Database Migrations with Prisma

This project uses Prisma for ORM and database schema migrations.

**Prerequisites:**
- Ensure your `DATABASE_URL` environment variable is correctly set in your `.env` file, pointing to your PostgreSQL (NeonDB) instance.
- Install Prisma CLI globally or use `npx prisma ...` for commands.

**Common Migration Commands:**

1.  **Define your schema:**
    Edit the `prisma/schema.prisma` file to define your database models and relations.

2.  **Generate Prisma Client:**
    After any changes to `schema.prisma`, regenerate Prisma Client:
    ```bash
    npx prisma generate
    # or npm run prisma:generate
    ```

3.  **Create a new migration:**
    When you've made schema changes and want to create a migration file:
    ```bash
    npx prisma migrate dev --name <your_migration_name>
    # or npm run prisma:migrate:dev -- --name <your_migration_name>
    ```
    Replace `<your_migration_name>` with a descriptive name (e.g., `add_user_roles_table`). This will:
    *   Create a new SQL migration file in the `prisma/migrations` directory.
    *   Apply the migration to your development database.
    *   Regenerate Prisma Client.

4.  **Apply migrations to production/other environments:**
    ```bash
    npx prisma migrate deploy
    # or npm run prisma:migrate:deploy
    ```
    This command applies all pending migrations. It's typically used in deployment scripts.

5.  **Introspect an existing database (if you started with an existing DB):**
    ```bash
    npx prisma db pull
    # or npm run prisma:db:pull
    ```
    This will populate your `schema.prisma` based on the existing database structure. You would then typically create an initial migration.

6.  **Push schema changes directly (for prototyping, not recommended for production):**
    ```bash
    npx prisma db push
    # or npm run prisma:db:push
    ```
    This syncs your schema with the database without creating explicit migration files. Use with caution.

7.  **Open Prisma Studio (GUI for your database):**
    ```bash
    npx prisma studio
    # or npm run prisma:studio
    ```

8.  **Seed Initial Data:**
    After your schema is migrated and tables are created, you can populate the database with initial data using the seed script.
    ```bash
    npx prisma db seed
    # or npm run db:seed
    ```
    The seed script is located at `prisma/seed.ts`.
    To use your existing localStorage data for seeding:
    1.  Open your browser's developer tools.
    2.  Go to the "Application" tab, then "Local Storage".
    3.  Find the keys for your Zustand stores (e.g., `inventory-storage`, `settings-storage`).
    4.  Copy the JSON value associated with each key.
    5.  **Important:** If your localStorage data is encrypted (check the `localStorageEncryptionStatus` key or if values start with `enc::`), you **must decrypt it first**. You can temporarily add a button in your UI to call `decryptAllStoreData()` from `localStorageEncryptionService.ts` and then copy the decrypted values.
    6.  Open `prisma/seed.ts` in your code editor.
    7.  Find the `localStorageData` object near the top of the file.
    8.  Paste your exported (and decrypted) data into the corresponding arrays within this object (e.g., paste category data into `localStorageData.categories`, item data into `localStorageData.items`). Ensure the structure matches the examples provided in the comments within `prisma/seed.ts`.
    9.  Save `prisma/seed.ts`.
    10. Run `npm run db:seed`. The script will attempt to use this data to populate your database, creating related entities like categories or units if they don't exist based on the names provided in your item data. If `localStorageData` arrays are left empty, the script will use its internal defaults or seed minimal sample data.

Refer to the [Prisma Migrate documentation](https://www.prisma.io/docs/concepts/components/prisma-migrate) and [Prisma Seeding documentation](https://www.prisma.io/docs/guides/database/seed-database) for more details.

```

## Key Changes in the Seed Script:

*   **`localStorageData` Placeholder:** A clearly marked `localStorageData` object is at the top. Comments guide the user on its structure and where to paste their exported, decrypted data.
*   **`getOrCreateEntity` Helper:** This function is used to find an existing Category, Unit, Supplier, or StorageLocation by name. If it doesn't exist, it creates it. This is crucial for ensuring that items from `localStorageData` (which might only have names for these relations) can be linked to proper database records.
*   **Ensuring Default Entities:** Default lists for categories, units, suppliers, and locations are defined. The script then creates a `Set` of all names to ensure (defaults + names from `localStorageData.categories/units/etc.` + names referenced in `localStorageData.items`). It iterates through this set and uses `getOrCreateEntity` to make sure each one exists in the database.
*   **Processing `localStorageData.items`:**
    *   If the user provides items in `localStorageData.items`, the script iterates through them.
    *   For each item, it uses `getOrCreateEntity` to get the database IDs for its `categoryName`, `unitName`, `supplierName`, and `locationName`.
    *   It then `upserts` the item into the `Item` table, connecting it to the retrieved foreign key IDs. `upsert` is used to avoid errors if an item with the same name already exists (it will update it instead, which is useful if the user re-runs the seed with slightly modified data).
*   **Default Item Fallback:** If `localStorageData.items` is empty, the script now seeds one default "A4 Exercise Books (Default)" item to ensure the database is not completely empty and showcases a working item linked to default entities.
*   **Error Handling:** Basic error handling is included, especially for the `getOrCreateEntity` function to catch potential unique constraint violations if there's a race condition (though `findUnique` then `create` should mostly prevent this).

Now, the user has a clear path to use their `localStorage` data for seeding:
1.  Manually export (and decrypt if necessary) their `localStorage` data.
2.  Edit the `prisma/seed.ts` file to paste this data into the `localStorageData` object.
3.  Run `npx prisma migrate dev --name setup_schema` (if they haven't already to create tables).
4.  Run `npm run db:seed`.

This provides the desired flexibility while keeping the seed script manageable.