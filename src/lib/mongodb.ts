// src/lib/mongodb.ts
import { MongoClient, ServerApiVersion, type MongoClientOptions } from 'mongodb';

const uri = process.env.MONGODB_URI;
const dbNameFromEnv = process.env.MONGODB_DB_NAME; // Explicitly get this from env

if (!uri) {
  throw new Error(
    'Please define the MONGODB_URI environment variable inside .env.local or your hosting environment variables. Example: mongodb+srv://username:password@cluster.mongodb.net/?retryWrites=true&w=majority'
  );
}

if (!dbNameFromEnv) {
  console.warn(
    'MONGODB_DB_NAME environment variable is not set. Defaulting to "schoolflow_db". It is recommended to set this explicitly in your .env file.'
  );
}
export const dbName = dbNameFromEnv || 'schoolflow_db'; // Use env var or default

const options: MongoClientOptions = {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
  tls: true, // Explicitly enable TLS; Atlas requires this.
  // minTLSVersion: 'TLSv1.2', // Atlas clusters typically support TLS 1.2+. Uncomment if facing specific TLS version issues.
  // tlsAllowInvalidCertificates: process.env.NODE_ENV === 'development', // DANGER: ONLY for local dev with self-signed certs, NOT for Atlas.
  connectTimeoutMS: 10000, // Optional: Set connection timeout
  socketTimeoutMS: 45000, // Optional: Set socket timeout
};

let client: MongoClient;
let clientPromise: Promise<MongoClient>;

declare global {
  // eslint-disable-next-line no-var
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

if (process.env.NODE_ENV === 'development') {
  // In development mode, use a global variable so that the value
  // is preserved across module reloads caused by HMR (Hot Module Replacement).
  if (!global._mongoClientPromise) {
    console.log('MongoDB: Creating new MongoClient instance (development mode). URI:', uri.replace(/:[^:]*@/, ':****@')); // Mask password in log
    client = new MongoClient(uri, options);
    global._mongoClientPromise = client.connect()
      .then(connectedClient => {
        console.log("MongoDB: Client connected successfully to database '", dbName, "' (development mode).");
        // Optional: Ping to confirm
        return connectedClient.db(dbName).command({ ping: 1 })
          .then(() => {
            console.log("MongoDB: Ping successful (development mode).");
            return connectedClient;
          })
          .catch(pingErr => {
            console.error("MongoDB: Ping failed after connection (development mode):", pingErr);
            // Depending on severity, you might want to close client or re-throw
            // For now, we'll assume the connection itself is okay if connect() succeeded.
            return connectedClient;
          });
      })
      .catch(err => {
        console.error("MongoDB: Failed to connect client (development mode). URI:", uri.replace(/:[^:]*@/, ':****@'), "Error:", err);
        // To make the error more visible and prevent HMR from hiding persistent connection issues.
        // Consider exiting or throwing to halt app startup on critical connection failure.
        throw err; // Or process.exit(1);
      });
  }
  clientPromise = global._mongoClientPromise;
} else {
  // In production mode, it's best to not use a global variable.
  console.log('MongoDB: Creating new MongoClient instance (production mode).');
  client = new MongoClient(uri, options);
  clientPromise = client.connect()
    .then(connectedClient => {
      console.log("MongoDB: Client connected successfully to database '", dbName, "' (production mode).");
       return connectedClient.db(dbName).command({ ping: 1 })
          .then(() => {
            console.log("MongoDB: Ping successful (production mode).");
            return connectedClient;
          })
          .catch(pingErr => {
            console.error("MongoDB: Ping failed after connection (production mode):", pingErr);
            return connectedClient; // Still return client, primary connection succeeded.
          });
    })
    .catch(err => {
      console.error("MongoDB: Failed to connect client (production mode). Error:", err);
      // In production, a failed DB connection is usually critical.
      throw err;
    });
}

// Export a module-scoped MongoClient promise. By doing this in a
// separate module, the client can be shared across functions.
export default clientPromise;
// dbName is already exported
