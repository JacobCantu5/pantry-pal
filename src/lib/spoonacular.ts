// Server-side Spoonacular client. Recipes come from thousands of food sites/blogs and
// link back to the original page. The API key stays on the server (SPOONACULAR_API_KEY).
// Every call is cached so the free daily point allowance goes a long way.
import { cacheLife } from "next/cache";
import { buildRecipe, popularityLevel, type Ingredient, type Recipe } from "./recipes";
import { createClient } from "./supabase/server";

const BASE = "https://api.spoonacular.com";

export const spoonacularEnabled = () => Boolean(process.env.SPOONACULAR_API_KEY);

type SpIngredient = { name: string; amount?: number; unit?: string; original?: string };
type SpStep = { step: string; equipment?: { name: string }[] };
type SpNutrient = { name: string; amount: number; unit: string };
export type SpRecipe = {
  id: number;
  title: string;
  image?: string;
  readyInMinutes?: number;
  servings?: number;
  sourceUrl?: string;
  sourceName?: string;
  spoonacularSourceUrl?: string;
  aggregateLikes?: number;
  veryPopular?: boolean;
  pricePerServing?: number; // US cents
  cuisines?: string[];
  dishTypes?: string[];
  usedIngredients?: SpIngredient[];
  missedIngredients?: SpIngredient[];
  extendedIngredients?: SpIngredient[];
  analyzedInstructions?: { steps: SpStep[] }[];
  instructions?: string | null;
  nutrition?: { nutrients?: SpNutrient[] };
};

export class QuotaError extends Error {}

async function call<T>(path: string, params: Record<string, string | number | boolean | undefined>): Promise<T> {
  const key = process.env.SPOONACULAR_API_KEY;
  if (!key) throw new Error("SPOONACULAR_API_KEY is not set");
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") q.set(k, String(v));
  const res = await fetch(`${BASE}${path}?${q}`, { headers: { "x-api-key": key } });
  if (res.status === 402 || res.status === 429) throw new QuotaError(`Spoonacular daily limit reached (${res.status})`);
  if (!res.ok) throw new Error(`Spoonacular ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return (await res.json()) as T;
}

export type SearchParams = {
  includeIngredients?: string; // comma-separated
  cuisine?: string;
  excludeCuisine?: string;
  diet?: string;
  sort?: "max-used-ingredients" | "min-missing-ingredients" | "popularity" | "healthiness" | "price" | "time";
  minProtein?: number;
  maxCarbs?: number;
  minFiber?: number;
  number?: number;
  offset?: number;
};

/** complexSearch with recipe info, instructions and used/missed ingredients in one call. */
async function cachedSearch(p: SearchParams): Promise<SpRecipe[]> {
  "use cache";
  cacheLife("days");
  const d = await call<{ results: SpRecipe[] }>("/recipes/complexSearch", {
    ...p,
    type: "main course",
    instructionsRequired: true,
    addRecipeInformation: true,
    addRecipeInstructions: true,
    fillIngredients: true,
    ignorePantry: true,
    number: Math.min(p.number ?? 30, 50),
  });
  return d.results ?? [];
}

async function cachedInfo(id: number): Promise<SpRecipe | null> {
  "use cache";
  cacheLife("weeks");
  return call<SpRecipe>(`/recipes/${id}/information`, { includeNutrition: false });
}

// ---- Quota guard: once we hit the daily limit, skip Spoonacular until it resets (00:00 UTC).
let blockedUntil = 0;
function nextUtcMidnight() {
  const d = new Date();
  d.setUTCHours(24, 0, 0, 0);
  return d.getTime();
}

// ---- Shared database cache (survives restarts and dev reloads; 3 days for searches, 30 for details).
const DAY_MS = 86_400_000;
const stableKey = (prefix: string, p: object) =>
  `${prefix}:${JSON.stringify(Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined && v !== "").sort()))}`;

async function dbGet<T>(key: string, maxAgeDays: number): Promise<T | null> {
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("recipe_cache").select("data,created_at").eq("key", key).maybeSingle();
    if (data && Date.now() - Date.parse(data.created_at as string) < maxAgeDays * DAY_MS) return data.data as T;
  } catch {
    /* cache is best-effort */
  }
  return null;
}

async function dbPut(key: string, value: unknown) {
  try {
    const supabase = await createClient();
    await supabase.from("recipe_cache").upsert({ key, data: value, created_at: new Date().toISOString() });
  } catch {
    /* cache is best-effort */
  }
}

async function guarded<T>(key: string, maxAgeDays: number, fetcher: () => Promise<T>): Promise<T> {
  const hit = await dbGet<T>(key, maxAgeDays);
  if (hit) return hit;
  if (Date.now() < blockedUntil) throw new QuotaError("Spoonacular daily limit reached (cached)");
  try {
    const fresh = await fetcher();
    await dbPut(key, fresh);
    return fresh;
  } catch (e) {
    if (e instanceof QuotaError) blockedUntil = nextUtcMidnight();
    throw e;
  }
}

/** Throws QuotaError when the day's points run out (callers fall back to TheMealDB). */
export function searchRecipes(p: SearchParams): Promise<SpRecipe[]> {
  // Ingredient order doesn't change results — normalise it so the cache hits more often.
  const norm = {
    ...p,
    includeIngredients: p.includeIngredients
      ?.split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
      .sort()
      .join(","),
  };
  return guarded(stableKey("sp:search", norm), 3, () => cachedSearch(norm));
}
export const recipeInfo = (id: number) => guarded(`sp:info:${id}`, 30, () => cachedInfo(id));

const stripHtml = (s: string) => s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const fmtAmount = (n?: number) => (n === undefined ? "" : Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100));

/** Map a Spoonacular result to our shared Recipe shape. */
export function toRecipe(sp: SpRecipe): Recipe {
  const raw = sp.extendedIngredients?.length
    ? sp.extendedIngredients
    : [...(sp.usedIngredients ?? []), ...(sp.missedIngredients ?? [])];
  const seen = new Set<string>();
  const ingredients: Ingredient[] = raw
    .filter((i) => i.name && !seen.has(i.name.toLowerCase()) && seen.add(i.name.toLowerCase()))
    .map((i) => ({ name: i.name, measure: [fmtAmount(i.amount), i.unit].filter(Boolean).join(" ") }));

  const steps = sp.analyzedInstructions?.[0]?.steps ?? [];
  const instructions = steps.length
    ? steps.map((s, n) => `${n + 1}. ${s.step.trim()}`).join("\n")
    : stripHtml(sp.instructions ?? "");
  const equipment = [...new Set(steps.flatMap((s) => (s.equipment ?? []).map((e) => e.name)))];

  const likes = sp.aggregateLikes ?? 0;
  const byName = popularityLevel(sp.title, 0);
  const level: 0 | 1 | 2 = sp.veryPopular || likes >= 250 || byName === 2 ? 2 : likes >= 40 ? 1 : 0;

  const pageUrl = sp.spoonacularSourceUrl ?? `https://spoonacular.com/recipes/${sp.id}`;
  // Recipes posted on Spoonacular itself come back with a dead "spoonacular.com/-123…" source link.
  const sourceOk = !!sp.sourceUrl && /^https?:\/\//.test(sp.sourceUrl) && !/spoonacular\.com\/-?\d+$/.test(sp.sourceUrl);
  return buildRecipe({
    id: `sp-${sp.id}`,
    provider: "spoonacular",
    name: sp.title,
    thumb: sp.image ?? "",
    category: sp.dishTypes?.includes("main course") ? "Main course" : (sp.dishTypes?.[0] ?? ""),
    area: sp.cuisines?.[0] ?? "",
    url: sourceOk ? sp.sourceUrl! : pageUrl,
    mealdbUrl: pageUrl,
    sourceName: sp.sourceName ?? null,
    youtube: null,
    likes,
    perServing: sp.pricePerServing ? Math.round(sp.pricePerServing) / 100 : null,
    servings: sp.servings ?? null,
    ingredients,
    instructions,
    equipment,
    minutes: sp.readyInMinutes ?? null,
    steps: steps.length || null,
    level,
  });
}

/** Full instructions text for a saved Spoonacular recipe (cached for weeks). */
export async function instructionsFor(externalId: string): Promise<string | null> {
  const id = Number(externalId.replace(/^sp-/, ""));
  if (!Number.isFinite(id) || !spoonacularEnabled()) return null;
  try {
    const info = await recipeInfo(id);
    if (!info) return null;
    const steps = info.analyzedInstructions?.[0]?.steps ?? [];
    return steps.length ? steps.map((s, n) => `${n + 1}. ${s.step.trim()}`).join("\n") : stripHtml(info.instructions ?? "") || null;
  } catch {
    return null;
  }
}

/** Grams of protein / carbs when the search used nutrient filters. */
export function nutrientNote(sp: SpRecipe, name: "Protein" | "Carbohydrates" | "Fiber"): number | null {
  const n = sp.nutrition?.nutrients?.find((x) => x.name === name);
  return n ? Math.round(n.amount) : null;
}
