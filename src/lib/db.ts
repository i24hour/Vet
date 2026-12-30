import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { AppError } from "./errors";

export type Row = Record<string, any>;
export interface Db {
  query<T = Row>(text: string, params?: unknown[]): Promise<T[]>;
  one<T = Row>(text: string, params?: unknown[]): Promise<T | null>;
}
export interface RootDb extends Db {
  tx<T>(fn: (db: Db) => Promise<T>): Promise<T>;
  close(): Promise<void>;
  readonly readOnly?: boolean;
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
  const pool = new pg.Pool({ connectionString: url, max: Number(process.env.DB_POOL_MAX || 10), connectionTimeoutMillis: 15_000 });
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

const RECHECK_MS = 60_000;

/**
 * For a temporary database that is deleted at `expiresAt` unless someone claims it. After that time,
 * an unreachable database is replaced by a read-only copy of the starter catalogue, so the public
 * pages keep working. The real database is checked again every minute.
 */
export function withReadOnlyFallback(primary: RootDb, expiresAt: number, retryDelayMs = 1000): RootDb {
  let fallback: Promise<RootDb> | undefined;
  let active: RootDb | undefined;
  let checkedAt = -Infinity;
  let checking: Promise<RootDb> | undefined;

  const reachable = async () => {
    for (let attempt = 0; attempt < 2; attempt++) {
      if (attempt) await new Promise((r) => setTimeout(r, retryDelayMs));
      try {
        await primary.query("select 1");
        return true;
      } catch (err) {
        console.error("database unreachable", (err as Error).message);
      }
    }
    return false;
  };

  const check = async () => {
    if (await reachable()) active = primary;
    else {
      fallback ??= connectLocal().then((lite) => ({ ...lite, readOnly: true })).catch((err) => {
        fallback = undefined;
        throw err;
      });
      active = await fallback;
    }
    checkedAt = Date.now();
    return active;
  };

  const current = async (): Promise<RootDb> => {
    if (Date.now() < expiresAt) return primary;
    if (active && Date.now() - checkedAt < RECHECK_MS) return active;
    checking ??= check().finally(() => { checking = undefined; });
    return checking;
  };

  return {
    get readOnly() { return Boolean(active?.readOnly); },
    query: async (t, p) => (await current()).query(t, p),
    one: async (t, p) => (await current()).one(t, p),
    tx: async (fn) => (await current()).tx(fn),
    close: async () => {
      await primary.close();
      if (fallback) await (await fallback).close();
    },
  };
}

const cache = globalThis as unknown as { __db?: Promise<RootDb> };

function root(): Promise<RootDb> {
  if (!cache.__db) {
    const url = process.env.DATABASE_URL?.trim();
    if (url) {
      const expiresAt = Date.parse(process.env.DATABASE_EXPIRES_AT?.trim() ?? "");
      const primary = connectPostgres(url);
      cache.__db = Promise.resolve(Number.isNaN(expiresAt) ? primary : withReadOnlyFallback(primary, expiresAt));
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

/** True while the site is serving the read-only copy described in `withReadOnlyFallback`. */
export async function isReadOnly(): Promise<boolean> {
  if (!process.env.DATABASE_EXPIRES_AT?.trim()) return false;
  const conn = await root();
  await conn.query("select 1");
  return Boolean(conn.readOnly);
}

export async function assertWritable() {
  if (await isReadOnly()) throw new AppError("Accounts and forms are temporarily unavailable. Please try again later.", 503);
}

export const sql = <T = Row>(text: string, params?: unknown[]) => db.query<T>(text, params);
export const one = <T = Row>(text: string, params?: unknown[]) => db.one<T>(text, params);
export const tx = <T>(fn: (t: Db) => Promise<T>) => db.tx(fn);
