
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
    strict: true, 
    deprecationErrors: true, 
  },
  tls: true, 
  connectTimeoutMS: 15000, 
  socketTimeoutMS: 60000,
};

let client: MongoClient;
let clientPromise: Promise<MongoClient>;

declare global {
  // eslint-disable-next-line no-var
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

const connectToMongoDB = async () => {
  try {
    // Log the URI being used (mask password)
    console.log('MongoDB: Attempting to connect with URI (password masked):', uri.replace(/:([^:]*@)/, ':****@'));
    await client.connect();
    console.log(`MongoDB: Successfully connected to MongoDB cluster. Target DB: "${dbName}".`);
    // Send a ping to confirm a successful connection
    await client.db(dbName).command({ ping: 1 });
    console.log("MongoDB: Ping to database successful.");
    return client;
  } catch (err: any) {
    console.error("MongoDB: CRITICAL - Failed to connect or ping the database.");
    // More detailed error logging for specific error types
    if (err.name === 'MongoServerSelectionError') {
      console.error("MongoDB Detail (MongoServerSelectionError):", err.message);
      console.error("MongoDB Hint: This might be due to incorrect URI (e.g., wrong credentials, unescaped special characters in password), IP Whitelist issues on MongoDB Atlas, or network problems preventing connection to Atlas servers.");
    } else if (err.message && (err.message.includes('SSL routines') || err.message.includes('tls') || err.message.includes('TLS'))) {
      console.error("MongoDB Detail (SSL/TLS Error):", err.message);
      console.error("MongoDB Hint: This often points to issues with TLS/SSL setup, certificate validation, or network configurations (firewalls, proxies) blocking secure connections. Ensure your environment supports the required TLS version for Atlas and that your connection string is configured for TLS (usually by default with `mongodb+srv://`).");
    } else {
      console.error("MongoDB Detail (Other Error):", err); // Log the full error object for other cases
    }
    // It's often better to let the application crash or handle this critical failure upstream
    // rather than trying to close the client here if connect() itself failed.
    // await client.close().catch(closeErr => console.error("MongoDB: Failed to close client after connection error:", closeErr));
    throw err; // Re-throw the error to make it clear the connection failed
  }
};


if (process.env.NODE_ENV === 'development') {
  if (!global._mongoClientPromise) {
    console.log('MongoDB: Initializing new MongoClient instance (Development Mode).');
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
