// Demo mode: a visitor's sample kitchen lives entirely in their own browser cookies.
// Nothing here talks to Supabase, so the demo needs no account and can't touch real data.
// Safe to import on client and server.

export const DEMO_COOKIE = "pp-demo";
export const DEMO_MAX_AGE = 60 * 60 * 24; // one day
export const DEMO_USER_ID = "demo";
/** Set by /demo so the next page plays the fridge intro once; the intro script clears it. */
export const DEMO_INTRO_COOKIE = "pp-demo-intro";

/** Cookies hold ~4 KB each; three of these stay well under request header limits. */
const CHUNK = 3000;
export const DEMO_CHUNKS = 3;

export type Row = Record<string, unknown>;
export type DemoTable = "items" | "shopping_items" | "saved_recipes" | "receipts";
export type DemoState = { next: number } & Record<DemoTable, Row[]>;

// Rows are stored as arrays in this column order to save space. Only append new columns.
const COLUMNS: Record<DemoTable, string[]> = {
  items: ["id", "name", "category", "quantity", "unit", "location", "expires_on", "added_at"],
  shopping_items: ["id", "name", "quantity", "unit", "checked", "created_at", "checked_at"],
  saved_recipes: [
    "id", "source", "external_id", "title", "image_url", "source_url", "area", "category",
    "minutes", "servings", "tier", "ingredients", "instructions", "notes", "created_at", "updated_at",
  ],
  receipts: ["id", "store", "purchased_on", "total", "item_count", "created_at"],
};
const TABLES = Object.keys(COLUMNS) as DemoTable[];
const TIMES = new Set(["added_at", "created_at", "updated_at", "checked_at"]);

/** Values the real database would fill in, restored when reading. */
const FIXED: Record<DemoTable, Row> = {
  items: { status: "active" },
  shopping_items: { user_id: DEMO_USER_ID },
  saved_recipes: {},
  receipts: {},
};

const demoId = (n: number) => `00000000-0000-4000-8000-${n.toString(16).padStart(12, "0")}`;
export const takeId = (s: DemoState) => demoId(s.next++);

function toBase64Url(text: string): string {
  let bin = "";
  for (const b of new TextEncoder().encode(text)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): string {
  const bin = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

/** Split into cookie-sized parts, or null when it no longer fits. */
export function encodeState(state: DemoState): string[] | null {
  const packed = TABLES.map((t) =>
    state[t].map((row) =>
      COLUMNS[t].map((c) => {
        const v = row[c] ?? null;
        if (v === null) return 0;
        if (c === "id") return parseInt(String(v).slice(-12), 16);
        if (TIMES.has(c)) return Math.floor(Date.parse(String(v)) / 1000);
        return v;
      }),
    ),
  );
  const text = toBase64Url(JSON.stringify([state.next, ...packed]));
  if (text.length > CHUNK * DEMO_CHUNKS) return null;
  const parts: string[] = [];
  for (let i = 0; i < text.length; i += CHUNK) parts.push(text.slice(i, i + CHUNK));
  return parts;
}

const NUMERIC = new Set(["quantity", "total", "item_count"]);

export function decodeState(parts: string[]): DemoState | null {
  try {
    const [next, ...tables] = JSON.parse(fromBase64Url(parts.join(""))) as [number, ...unknown[][][]];
    if (!Number.isInteger(next) || tables.length !== TABLES.length) return null;
    const state = { next } as DemoState;
    TABLES.forEach((t, i) => {
      state[t] = tables[i].map((values) => {
        const row: Row = { ...FIXED[t] };
        COLUMNS[t].forEach((c, j) => {
          const v = values[j];
          if (c === "id") row[c] = demoId(Number(v));
          else if (c === "checked") row[c] = Boolean(v);
          else if (v === 0 && !NUMERIC.has(c)) row[c] = null;
          else if (TIMES.has(c)) row[c] = new Date(Number(v) * 1000).toISOString();
          else row[c] = v ?? null;
        });
        return row;
      });
    });
    return state;
  } catch {
    return null; // tampered with or truncated: the caller starts a fresh demo
  }
}

export const chunkName = (i: number) => `${DEMO_COOKIE}.${i}`;

/** Reassemble the parts from a cookie reader. Empty when there's no demo. */
export function readParts(get: (name: string) => string | undefined): string[] {
  const parts: string[] = [];
  for (let i = 0; i < DEMO_CHUNKS; i++) {
    const v = get(chunkName(i));
    if (!v) break;
    parts.push(v);
  }
  return parts;
}
