
# Firebase Studio

This is a NextJS starter in Firebase Studio.

To get started, take a look at src/app/page.tsx.

## Database Migrations

This project uses `node-pg-migrate` for managing database schema changes.

**Prerequisites:**
- Ensure your `DATABASE_URL` environment variable is correctly set in your `.env` file, pointing to your PostgreSQL (NeonDB) instance.

**Common Migration Commands:**

1.  **Create a new migration file:**
    ```bash
    npm run migrate:create <your_migration_name>
    ```
    Replace `<your_migration_name>` with a descriptive name for your migration (e.g., `add_user_roles_table`). This will generate a new `.js` file in the `/migrations` directory.

2.  **Run pending migrations (apply changes to the database):**
    ```bash
    npm run migrate:up
    ```
    This will execute the `up` function of all pending migration files.

3.  **Rollback the last applied migration:**
    ```bash
    npm run migrate:down
    ```
    This will execute the `down` function of the most recently applied migration.

4.  **Rollback a specific number of migrations:**
    ```bash
    npm run migrate:down -- <number>
    ```
    Replace `<number>` with the number of migrations you want to roll back.

**Migration File Structure:**
Each migration file should export an `up` function and a `down` function.
-   The `up` function contains the logic to apply the schema changes.
-   The `down` function contains the logic to revert the schema changes.

Refer to the `node-pg-migrate` documentation for more details on available schema manipulation functions.
