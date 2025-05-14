
// src/lib/mongodb.ts
import { MongoClient, ServerApiVersion, type MongoClientOptions } from 'mongodb';

const uri = process.env.MONGODB_URI;
const dbNameFromEnv = process.env.MONGODB_DB_NAME;

if (!uri) {
  console.error(
    'CRITICAL: MONGODB_URI environment variable is not defined. Please define it in .env.local or your hosting environment. Example: mongodb+srv://<username>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority'
  );
  throw new Error(
    'MONGODB_URI not defined. Application cannot connect to the database.'
  );
}

if (!dbNameFromEnv) {
  console.warn(
    'MONGODB_DB_NAME environment variable is not set. Defaulting to "schoolflow_db". It is strongly recommended to set this explicitly in your .env file for clarity and control.'
  );
}
export const dbName = dbNameFromEnv || 'schoolflow_db';

const options: MongoClientOptions = {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true, // Ensures usage of Stable API features
    deprecationErrors: true, // Throws an error for deprecated features
  },
  tls: true, 
  connectTimeoutMS: 15000, // Increased timeout
  socketTimeoutMS: 60000,  // Increased timeout
  //retryWrites: true, // Already in typical Atlas URI, but good to be aware of
  //w: 'majority', // Already in typical Atlas URI
};

let client: MongoClient;
let clientPromise: Promise<MongoClient>;

declare global {
  // eslint-disable-next-line no-var
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

const connectToMongoDB = async () => {
  try {
    await client.connect();
    console.log(`MongoDB: Successfully connected to MongoDB cluster. Target DB: "${dbName}".`);
    await client.db(dbName).command({ ping: 1 });
    console.log("MongoDB: Ping to database successful.");
    return client;
  } catch (err: any) {
    console.error("MongoDB: CRITICAL - Failed to connect or ping the database. Error:", err.message);
    // Optional: More detailed error logging, e.g., err.stack or specific error codes
    if (err.name === 'MongoServerSelectionError') {
      console.error("MongoDB: This might be due to incorrect URI, IP Whitelist issues, or network problems.");
    }
    await client.close().catch(closeErr => console.error("MongoDB: Failed to close client after connection error:", closeErr));
    throw err; // Re-throw the error to prevent the application from starting/continuing with a bad DB connection
  }
};


if (process.env.NODE_ENV === 'development') {
  if (!global._mongoClientPromise) {
    console.log('MongoDB: Initializing new MongoClient instance (Development Mode). URI (password masked):', uri.replace(/:([^:]*@)/, ':****@'));
    client = new MongoClient(uri, options);
    global._mongoClientPromise = connectToMongoDB();
  }
  clientPromise = global._mongoClientPromise;
} else {
  console.log('MongoDB: Initializing new MongoClient instance (Production Mode).');
  client = new MongoClient(uri, options);
  clientPromise = connectToMongoDB();
}

export default clientPromise;
