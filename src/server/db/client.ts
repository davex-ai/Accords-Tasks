import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

type Database = NodePgDatabase<typeof schema>;

type DbState = {
  pool?: Pool;
  db?: Database;
};

const globalForDb = globalThis as unknown as { __calmdoDb?: DbState };

function resolveConnectionString(): string {
  const isTest = process.env.VITEST === "true" || process.env.NODE_ENV === "test";
  const url = isTest ? process.env.TEST_DATABASE_URL : process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      isTest
        ? "TEST_DATABASE_URL is not set. Tests only use the test database."
        : "DATABASE_URL is not set.",
    );
  }
  return url;
}

function getState(): DbState {
  if (!globalForDb.__calmdoDb) {
    globalForDb.__calmdoDb = {};
  }
  return globalForDb.__calmdoDb;
}

export function getDb(): Database {
  const state = getState();
  if (!state.db) {
    const pool = new Pool({ connectionString: resolveConnectionString() });
    state.pool = pool;
    state.db = drizzle(pool, { schema });
  }
  return state.db;
}

export const db: Database = new Proxy({} as Database, {
  get(_target, prop) {
    const instance = getDb();
    const value = Reflect.get(instance, prop, instance);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

export async function closeDb(): Promise<void> {
  const state = globalForDb.__calmdoDb;
  if (state?.pool) {
    await state.pool.end();
  }
  globalForDb.__calmdoDb = undefined;
}
