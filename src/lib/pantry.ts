export type Location = "fridge" | "freezer" | "pantry";

export type Item = {
  id: string;
  name: string;
  category: string | null;
  quantity: number;
  unit: string | null;
  location: Location;
  expires_on: string | null; // YYYY-MM-DD
  status: "active" | "used" | "tossed";
  added_at: string;
};

export type ShelfDefault = {
  id: number;
  name: string;
  icon: string;
  category: string;
  location: Location;
  days: number;
};

export const LOCATIONS: { value: Location; label: string }[] = [
  { value: "fridge", label: "Fridge" },
  { value: "freezer", label: "Freezer" },
  { value: "pantry", label: "Pantry" },
];

/** Today's date in the user's local timezone as YYYY-MM-DD. */
export function todayISO(): string {
  const d = new Date();
  return toISO(d);
}

export function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDaysISO(days: number, from = new Date()): string {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return toISO(d);
}

/** Whole days from today until the given date (negative = past). */
export function daysUntil(iso: string, today = todayISO()): number {
  const [y1, m1, d1] = today.split("-").map(Number);
  const [y2, m2, d2] = iso.split("-").map(Number);
  const a = Date.UTC(y1, m1 - 1, d1);
  const b = Date.UTC(y2, m2 - 1, d2);
  return Math.round((b - a) / 86_400_000);
}

export type Freshness = { label: string; chip: string; rank: number };

/** Maps an expiry date to the freshness chip language used across the app. */
export function freshness(expires_on: string | null, today = todayISO()): Freshness {
  if (!expires_on) return { label: "No date", chip: "bg-ink/10", rank: 3 };
  const n = daysUntil(expires_on, today);
  if (n < 0) return { label: n === -1 ? "Expired yesterday" : `Expired ${-n}d ago`, chip: "bg-tomato", rank: 0 };
  if (n === 0) return { label: "Use today", chip: "bg-tomato", rank: 0 };
  if (n === 1) return { label: "Tomorrow", chip: "bg-sunflower", rank: 1 };
  if (n <= 3) return { label: `${n} days`, chip: "bg-sunflower", rank: 1 };
  if (n < 14) return { label: `${n} days`, chip: "bg-mint", rank: 2 };
  const weeks = Math.round(n / 7);
  return { label: weeks < 9 ? `${weeks} weeks` : "Months", chip: "bg-mint", rank: 2 };
}

export type Bucket = "today" | "week" | "good";

export const BUCKETS: { key: Bucket; title: string; chip: string; empty: string }[] = [
  { key: "today", title: "Use it today", chip: "bg-tomato", empty: "Nothing urgent. Nice." },
  { key: "week", title: "This week", chip: "bg-sunflower", empty: "Nothing expiring this week." },
  { key: "good", title: "All good", chip: "bg-mint", empty: "Nothing here yet." },
];

/** Dashboard grouping: expired/today, within 7 days, everything else. */
export function bucketOf(expires_on: string | null, today = todayISO()): Bucket {
  if (!expires_on) return "good";
  const n = daysUntil(expires_on, today);
  if (n <= 0) return "today";
  if (n <= 7) return "week";
  return "good";
}

/** Soonest-expiring first; undated items last. */
export function sortByExpiry(a: Item, b: Item): number {
  if (a.expires_on === b.expires_on) return a.name.localeCompare(b.name);
  if (!a.expires_on) return 1;
  if (!b.expires_on) return -1;
  return a.expires_on < b.expires_on ? -1 : 1;
}
