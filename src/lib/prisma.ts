
import { PrismaClient } from '@prisma/client';

declare global {
  // eslint-disable-next-line no-unused-vars
  var prisma: PrismaClient | undefined;
}

let prismaInstance: PrismaClient;

if (!process.env.DATABASE_URL) {
  console.error("FATAL ERROR: DATABASE_URL environment variable is not set.");
  // In a real application, you might want to throw an error here to prevent startup
  // or handle it more gracefully depending on whether DB is critical at build time.
  // For now, we'll let it try to initialize, but queries will fail.
  // This helps identify the root cause quickly.
}

if (process.env.NODE_ENV === 'production') {
  prismaInstance = new PrismaClient({
    log: ['error', 'warn'],
  });
  console.log("Prisma Client initialized in production mode.");
} else {
  if (!global.prisma) {
    global.prisma = new PrismaClient({
      log: ['query', 'info', 'warn', 'error'],
    });
    console.log("Prisma Client initialized in development mode.");
  }
  prismaInstance = global.prisma;
}

export default prismaInstance;
