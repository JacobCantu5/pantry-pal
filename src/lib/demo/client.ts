// A tiny stand-in for the Supabase client, covering the calls this app makes, backed by the
// demo cookies. Pages and components use it through the normal createClient() helpers.
import type { SupabaseClient } from "@supabase/supabase-js";
import { DEMO_DEFAULTS, seedState } from "./seed";
import { decodeState, DEMO_USER_ID, encodeState, takeId, type DemoState, type DemoTable, type Row } from "./state";

export type DemoStorage = { read(): string[]; write(parts: string[]): void };
type Result = { data: unknown; error: { message: string } | null };

const FULL = "The demo kitchen is full. Remove something, or start the demo over.";
const UNAVAILABLE = "That isn't available in the demo.";
const EDITABLE = new Set<string>(["items", "shopping_items", "saved_recipes", "receipts"]);

/** Tables that are the same for every demo visitor. */
const READ_ONLY: Record<string, Row[]> = {
  shelf_life_defaults: DEMO_DEFAULTS,
  profiles: [{ id: DEMO_USER_ID, display_name: "there", reminder_email: false, reminder_push: false }],
};

function withDefaults(table: DemoTable, row: Row, state: DemoState): Row {
  const now = new Date().toISOString();
  const base = { id: takeId(state) };
  switch (table) {
    case "items":
      return { ...base, category: null, quantity: 1, unit: null, location: "fridge", expires_on: null, added_at: now, ...row, status: "active" };
    case "shopping_items":
      return { ...base, user_id: DEMO_USER_ID, quantity: 1, unit: null, checked: false, created_at: now, checked_at: null, ...row };
    case "saved_recipes":
      return { ...base, external_id: null, image_url: null, area: null, category: null, created_at: now, updated_at: now, ...row };
    case "receipts":
      return { ...base, store: null, total: null, item_count: 0, purchased_on: now.slice(0, 10), created_at: now, ...row };
  }
}

const compare = (a: unknown, b: unknown) =>
  typeof a === "number" && typeof b === "number" ? a - b : String(a ?? "").localeCompare(String(b ?? ""));

class DemoQuery implements PromiseLike<Result> {
  private op: "select" | "insert" | "update" | "delete" | "upsert" = "select";
  private payload: Row[] = [];
  private filters: ((r: Row) => boolean)[] = [];
  private sorts: { col: string; dir: 1 | -1 }[] = [];
  private max = Infinity;
  private one: "single" | "maybe" | null = null;

  constructor(
    private storage: DemoStorage,
    private table: string,
  ) {}

  select() {
    return this; // whole rows are fine: callers pick the columns they need
  }
  insert(rows: Row | Row[]) {
    return this.write("insert", rows);
  }
  upsert(rows: Row | Row[]) {
    return this.write("upsert", rows);
  }
  update(patch: Row) {
    return this.write("update", patch);
  }
  delete() {
    return this.write("delete", []);
  }
  private write(op: DemoQuery["op"], rows: Row | Row[]) {
    this.op = op;
    this.payload = Array.isArray(rows) ? rows : [rows];
    return this;
  }
  eq(col: string, v: unknown) {
    return this.where((r) => r[col] === v);
  }
  neq(col: string, v: unknown) {
    return this.where((r) => r[col] !== v);
  }
  gte(col: string, v: string | number) {
    return this.where((r) => compare(r[col], v) >= 0);
  }
  in(col: string, vs: unknown[]) {
    return this.where((r) => vs.includes(r[col]));
  }
  private where(f: (r: Row) => boolean) {
    this.filters.push(f);
    return this;
  }
  order(col: string, opts?: { ascending?: boolean }) {
    this.sorts.push({ col, dir: opts?.ascending === false ? -1 : 1 });
    return this;
  }
  limit(n: number) {
    this.max = n;
    return this;
  }
  single() {
    this.one = "single";
    return this;
  }
  maybeSingle() {
    this.one = "maybe";
    return this;
  }

  then<A = Result, B = never>(ok?: ((v: Result) => A | PromiseLike<A>) | null, fail?: ((e: unknown) => B | PromiseLike<B>) | null) {
    return Promise.resolve(this.run()).then(ok, fail);
  }

  private run(): Result {
    if (!EDITABLE.has(this.table)) {
      if (this.op !== "select") return { data: null, error: { message: UNAVAILABLE } };
      return this.shape(READ_ONLY[this.table] ?? []);
    }
    const table = this.table as DemoTable;
    const state = decodeState(this.storage.read()) ?? seedState(new Date().toISOString().slice(0, 10));
    const hit = (r: Row) => this.filters.every((f) => f(r));
    if (this.op === "select") return this.shape(state[table]);

    let touched: Row[] = [];
    if (this.op === "delete") {
      touched = state[table].filter(hit);
      state[table] = state[table].filter((r) => !hit(r));
    } else if (this.op === "update") {
      state[table] = state[table].map((r) => {
        if (!hit(r)) return r;
        const next = { ...r, ...this.payload[0], ...(table === "saved_recipes" ? { updated_at: new Date().toISOString() } : {}) };
        touched.push(next);
        return next;
      });
      // Used-up and tossed food is never shown again, so the demo doesn't keep it.
      if (table === "items") state.items = state.items.filter((r) => r.status === "active");
    } else {
      const fresh = this.payload.filter(
        (p) => this.op !== "upsert" || !p.external_id || !state[table].some((r) => r.external_id === p.external_id),
      );
      touched = fresh.map((p) => withDefaults(table, p, state));
      state[table] = [...state[table], ...touched];
    }

    const parts = encodeState(state);
    if (!parts) return { data: null, error: { message: FULL } };
    this.storage.write(parts);
    this.filters = [];
    return this.shape(touched);
  }

  private shape(rows: Row[]): Result {
    let out = rows.filter((r) => this.filters.every((f) => f(r)));
    if (this.sorts.length) {
      out = [...out].sort((a, b) => {
        for (const { col, dir } of this.sorts) {
          const c = compare(a[col], b[col]);
          if (c) return c * dir;
        }
        return 0;
      });
    }
    out = out.slice(0, this.max);
    if (!this.one) return { data: out, error: null };
    if (!out.length && this.one === "single") return { data: null, error: { message: "Not found" } };
    return { data: out[0] ?? null, error: null };
  }
}

export function createDemoClient(storage: DemoStorage): SupabaseClient {
  const channel = {
    on: () => channel,
    subscribe: () => channel,
  };
  const client = {
    from: (table: string) => new DemoQuery(storage, table),
    rpc: async () => ({ data: null, error: { message: UNAVAILABLE } }),
    channel: () => channel,
    removeChannel: async () => "ok",
    auth: {
      getUser: async () => ({ data: { user: { id: DEMO_USER_ID, user_metadata: {} } }, error: null }),
      signOut: async () => ({ error: null }),
    },
  };
  // Only the calls above are used by the app; everything else would be undefined.
  return client as unknown as SupabaseClient;
}
