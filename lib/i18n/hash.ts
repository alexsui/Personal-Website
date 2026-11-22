import { createHash } from 'node:crypto';

function normalize(value: unknown): unknown {
  if (typeof value === 'string') return value.replace(/\r\n?/g, '\n');
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .filter((key) => (value as Record<string, unknown>)[key] !== undefined)
        .map((key) => [key, normalize((value as Record<string, unknown>)[key])])
    );
  }
  return value ?? null;
}

/** Deterministic short hash of the fields a translation was made from. */
export function hashSource(fields: unknown): string {
  return createHash('sha256').update(JSON.stringify(normalize(fields))).digest('hex').slice(0, 16);
}
