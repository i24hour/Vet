/** Deterministic UUID from a positive integer. Version nibble 4, variant 8. */
export function seedUuid(n: number): string {
  if (!Number.isInteger(n) || n < 1) {
    throw new Error(`seedUuid expects a positive integer, received ${n}`);
  }
  return `a11ce000-5eed-4000-8000-${n.toString(16).padStart(12, "0")}`;
}

export function sqlString(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

export function sqlBool(value: boolean): string {
  return value ? "true" : "false";
}

export function sqlNumber(value: number): string {
  if (!Number.isFinite(value)) throw new Error(`Invalid number: ${value}`);
  return String(value);
}

export function sqlJson(value: unknown): string {
  return `${sqlString(JSON.stringify(value))}::jsonb`;
}

export function joinLines(items: string[]): string {
  return items.join("\n");
}

export function wordCount(text: string): number {
  return text
    .replace(/[#*_`>-]/g, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(Boolean).length;
}
