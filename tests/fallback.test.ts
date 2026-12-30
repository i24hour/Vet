import { describe, expect, it } from "vitest";
import { withReadOnlyFallback, type RootDb } from "@/lib/db";

function fakePrimary() {
  const state = { up: true };
  const query = async <T>() => {
    if (!state.up) throw new Error("connection refused");
    return [{ source: "primary" }] as T[];
  };
  const db: RootDb = { query, one: async <T>() => (await query<T>())[0], tx: (fn) => fn(db), close: async () => {} };
  return { db, state };
}

describe("temporary database fallback", () => {
  it("keeps using the database before it expires", async () => {
    const { db, state } = fakePrimary();
    state.up = false;
    const conn = withReadOnlyFallback(db, Date.now() + 60_000, 0);
    await expect(conn.query("select 1")).rejects.toThrow("connection refused");
    expect(conn.readOnly).toBe(false);
  });

  it("keeps using a claimed database after the expiry time", async () => {
    const conn = withReadOnlyFallback(fakePrimary().db, Date.now() - 1, 0);
    expect(await conn.one("select 1")).toEqual({ source: "primary" });
    expect(conn.readOnly).toBe(false);
  });

  it("serves the starter catalogue read-only when the expired database is gone", async () => {
    const { db, state } = fakePrimary();
    state.up = false;
    const conn = withReadOnlyFallback(db, Date.now() - 1, 0);
    const row = await conn.one<{ n: number }>("select count(*)::int as n from courses");
    expect(row?.n).toBe(8);
    expect(conn.readOnly).toBe(true);
    await conn.close();
  });
});
