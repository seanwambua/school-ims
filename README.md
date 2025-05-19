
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
    The seed script is located at `prisma/seed.ts`. You can customize it to add your desired initial data. The `package.json` is configured to use `tsx` to run the TypeScript seed file directly.

Refer to the [Prisma Migrate documentation](https://www.prisma.io/docs/concepts/components/prisma-migrate) and [Prisma Seeding documentation](https://www.prisma.io/docs/guides/database/seed-database) for more details.
