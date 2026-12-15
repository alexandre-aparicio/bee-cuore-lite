import { MongoClient, type Db } from "mongodb";

export interface MongoConnection {
  readonly db: Db;
  ping(): Promise<void>;
  close(): Promise<void>;
}

export async function connectMongo(uri: string, database: string): Promise<MongoConnection> {
  const client = new MongoClient(uri, {
    maxPoolSize: 20,
    minPoolSize: 1,
    serverSelectionTimeoutMS: 10000
  });
  await client.connect();
  const db = client.db(database);
  await db.command({ ping: 1 });
  return {
    db,
    async ping() { await db.command({ ping: 1 }); },
    async close() { await client.close(); }
  };
}
