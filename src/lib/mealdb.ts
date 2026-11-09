// Server-side TheMealDB client (free public API, test key "1").
// Results are cached with "use cache" so repeat visits don't re-hit the API.
import { cacheLife } from "next/cache";

const BASE = "https://www.themealdb.com/api/json/v1/1";

export type RawMeal = Record<string, string | null>;
export type MealSummary = { idMeal: string; strMeal: string; strMealThumb: string };

async function getJSON<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}/${path}`);
  if (!res.ok) throw new Error(`TheMealDB ${res.status} for ${path}`);
  return (await res.json()) as T;
}

// Cached inner functions throw on failure so errors are never cached.
async function cachedByIngredient(ingredient: string): Promise<MealSummary[]> {
  "use cache";
  cacheLife("days");
  const d = await getJSON<{ meals: MealSummary[] | null }>(
    `filter.php?i=${encodeURIComponent(ingredient.replace(/ /g, "_"))}`,
  );
  return d.meals ?? [];
}

async function cachedByCategory(category: string): Promise<MealSummary[]> {
  "use cache";
  cacheLife("days");
  const d = await getJSON<{ meals: MealSummary[] | null }>(`filter.php?c=${encodeURIComponent(category)}`);
  return d.meals ?? [];
}

async function cachedByArea(area: string): Promise<MealSummary[]> {
  "use cache";
  cacheLife("days");
  const d = await getJSON<{ meals: MealSummary[] | null }>(`filter.php?a=${encodeURIComponent(area)}`);
  return d.meals ?? [];
}

async function cachedLookup(id: string): Promise<RawMeal | null> {
  "use cache";
  cacheLife("weeks");
  const d = await getJSON<{ meals: RawMeal[] | null }>(`lookup.php?i=${encodeURIComponent(id)}`);
  return d.meals?.[0] ?? null;
}

/** Name search returns full meal details, so no extra lookups are needed. */
async function cachedSearch(term: string): Promise<RawMeal[]> {
  "use cache";
  cacheLife("weeks");
  const d = await getJSON<{ meals: RawMeal[] | null }>(`search.php?s=${encodeURIComponent(term)}`);
  return d.meals ?? [];
}

async function cachedIngredientNames(): Promise<string[]> {
  "use cache";
  cacheLife("weeks");
  const d = await getJSON<{ meals: { strIngredient: string }[] | null }>("list.php?i=list");
  return (d.meals ?? []).map((m) => m.strIngredient).filter(Boolean);
}

const safe = async <T>(p: Promise<T>, fallback: T): Promise<T> => {
  try {
    return await p;
  } catch (e) {
    console.error("[mealdb]", e);
    return fallback;
  }
};

export const mealsByIngredient = (i: string) => safe(cachedByIngredient(i), []);
export const mealsByCategory = (c: string) => safe(cachedByCategory(c), []);
export const mealsByArea = (a: string) => safe(cachedByArea(a), []);
export const ingredientNames = () => safe(cachedIngredientNames(), []);
export const searchMeals = (term: string) => safe(cachedSearch(term), []);

/** Look up full meal details with limited concurrency. */
export async function lookupMany(ids: string[], concurrency = 8): Promise<RawMeal[]> {
  const out: (RawMeal | null)[] = new Array(ids.length).fill(null);
  let next = 0;
  async function worker() {
    while (next < ids.length) {
      const i = next++;
      out[i] = await safe(cachedLookup(ids[i]), null);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, ids.length) }, worker));
  return out.filter((m): m is RawMeal => m !== null);
}
