import mongoose from 'mongoose';
import { ensureSeed } from './seed';

type Cache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null; seeded: Promise<void> | null };

const g = globalThis as unknown as { __qhMongo?: Cache };
const cache: Cache = g.__qhMongo ?? (g.__qhMongo = { conn: null, promise: null, seeded: null });

export async function db(): Promise<typeof mongoose> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not configured');
  if (!cache.conn) {
    if (!cache.promise) {
      cache.promise = mongoose.connect(uri, { bufferCommands: false, serverSelectionTimeoutMS: 10_000, maxPoolSize: 10 });
    }
    try {
      cache.conn = await cache.promise;
    } catch (err) {
      cache.promise = null;
      throw err;
    }
  }
  if (!cache.seeded) cache.seeded = ensureSeed().catch((e) => { cache.seeded = null; throw e; });
  await cache.seeded;
  return cache.conn;
}
