import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";

export type Row = Record<string, any>;
export interface Db {
  query<T = Row>(text: string, params?: unknown[]): Promise<T[]>;
  one<T = Row>(text: string, params?: unknown[]): Promise<T | null>;
}
export interface RootDb extends Db {
  tx<T>(fn: (db: Db) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

type Raw = (text: string, params: unknown[]) => Promise<Row[]>;

function wrap(raw: Raw): Db {
  return {
    query: async <T>(text: string, params: unknown[] = []) => (await raw(text, params)) as T[],
    one: async <T>(text: string, params: unknown[] = []) => ((await raw(text, params))[0] as T) ?? null,
  };
}

// Return numbers for numeric and bigint so both drivers behave the same.
pg.types.setTypeParser(1700, (v) => Number(v));
pg.types.setTypeParser(20, (v) => Number(v));

export function connectPostgres(url: string): RootDb {
  const pool = new pg.Pool({ connectionString: url, max: Number(process.env.DB_POOL_MAX || 10) });
  pool.on("error", (err) => console.error("postgres pool error", err.message));
  const base = wrap(async (t, p) => (await pool.query(t, p)).rows);
  return {
    ...base,
    async tx(fn) {
      const client = await pool.connect();
      try {
        await client.query("begin");
        const result = await fn(wrap(async (t, p) => (await client.query(t, p)).rows));
        await client.query("commit");
        return result;
      } catch (err) {
        await client.query("rollback").catch(() => undefined);
        throw err;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}

export async function connectLocal(dir?: string): Promise<RootDb> {
  const lite = new PGlite({ dataDir: dir, parsers: { 1700: (v: string) => Number(v), 20: (v: string) => Number(v) } });
  try {
    await lite.exec("create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())");
    const done = new Set((await lite.query<{ name: string }>("select name from schema_migrations")).rows.map((r) => r.name));
    const folder = path.join(process.cwd(), "migrations");
    const files = (await readdir(folder)).filter((f) => f.endsWith(".sql")).sort();
    for (const file of files.filter((f) => !done.has(f))) {
      const text = await readFile(path.join(folder, file), "utf8");
      await lite.transaction(async (t) => {
        await t.exec(text);
        await t.query("insert into schema_migrations (name) values ($1)", [file]);
      });
    }
  } catch (err) {
    await lite.close().catch(() => undefined);
    throw err;
  }
  const base = wrap(async (t, p) => (await lite.query<Row>(t, p)).rows);
  return {
    ...base,
    tx: (fn) => lite.transaction((t) => fn(wrap(async (q, p) => (await t.query<Row>(q, p)).rows))),
    close: () => lite.close(),
  };
}

const cache = globalThis as unknown as { __db?: Promise<RootDb> };

function root(): Promise<RootDb> {
  if (!cache.__db) {
    const url = process.env.DATABASE_URL?.trim();
    if (url) {
      cache.__db = Promise.resolve(connectPostgres(url));
    } else {
      const building = process.env.NEXT_PHASE === "phase-production-build";
      const localAllowed = process.env.NODE_ENV !== "production" || process.env.ALLOW_LOCAL_DB === "1" || building;
      if (process.env.CURSOR_APP_ID && !building) throw new Error("DATABASE_URL is not set");
      if (!localAllowed) throw new Error("DATABASE_URL must be set in production");
      const memory = building || process.env.VITEST || process.env.LOCAL_DB_DIR === "memory";
      cache.__db = connectLocal(memory ? undefined : process.env.LOCAL_DB_DIR || ".pglite").catch((err) => {
        cache.__db = undefined;
        throw err;
      });
    }
  }
  return cache.__db;
}

export const db: RootDb = {
  query: async (t, p) => (await root()).query(t, p),
  one: async (t, p) => (await root()).one(t, p),
  tx: async (fn) => (await root()).tx(fn),
  close: async () => {
    if (cache.__db) await (await cache.__db).close();
    cache.__db = undefined;
  },
};

export const sql = <T = Row>(text: string, params?: unknown[]) => db.query<T>(text, params);
export const one = <T = Row>(text: string, params?: unknown[]) => db.one<T>(text, params);
export const tx = <T>(fn: (t: Db) => Promise<T>) => db.tx(fn);
