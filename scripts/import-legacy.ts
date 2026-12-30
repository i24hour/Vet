// Usage: npm run import:legacy -- path/to/export.json   (format: docs/DATABASE.md)
import { readFile } from "node:fs/promises";
import { db } from "../src/lib/db";
import { importLegacy } from "../src/lib/legacy";

const file = process.argv[2];
if (!file) { console.error("Usage: npm run import:legacy -- <export.json>"); process.exit(1); }
console.log(await importLegacy(JSON.parse(await readFile(file, "utf8"))));
await db.close();
