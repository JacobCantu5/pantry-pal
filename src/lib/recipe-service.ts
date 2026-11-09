import { ingredientNames, lookupMany, mealsByArea, mealsByIngredient, searchMeals } from "./mealdb";
import {
  dietScore,
  itemMatches,
  matchToKitchen,
  regionOf,
  US_AREAS,
  mealdbNamesFor,
  parseMeal,
  POPULAR_TERMS,
  popularityLevel,
  seeded,
  type DietGoal,
  type Recipe,
  type RecipeMatch,
  type UserItem,
} from "./recipes";

/** Familiarity below this is hidden unless we'd otherwise run short. */
const MIN_FAMILIARITY = 4;

/** Well-known everyday dishes (from name searches), deduped. Cached per search. */
async function popularRecipes(): Promise<Recipe[]> {
  const lists = await Promise.all(POPULAR_TERMS.map((t) => searchMeals(t)));
  const seen = new Map<string, Recipe>();
  for (const raw of lists.flat()) {
    const r = parseMeal(raw, popularityLevel(raw.strMeal ?? "", 1));
    if (r.category !== "Dessert" && !seen.has(r.id)) seen.set(r.id, r);
  }
  return [...seen.values()];
}

/** Meal IDs that use your ingredients, scored by overlap (urgent items count double). */
async function kitchenCandidateIds(items: UserItem[], limit: number): Promise<string[]> {
  const catalog = await ingredientNames();
  const ordered = [...items].sort((a, b) => Number(b.urgent) - Number(a.urgent));
  const searches = new Map<string, number>();
  for (const it of ordered) {
    for (const n of mealdbNamesFor(it.name, catalog)) {
      searches.set(n, Math.max(searches.get(n) ?? 0, it.urgent ? 2 : 1));
    }
    if (searches.size >= 8) break;
  }
  const scores = new Map<string, number>();
  await Promise.all(
    [...searches].map(async ([name, weight]) => {
      for (const m of await mealsByIngredient(name)) scores.set(m.idMeal, (scores.get(m.idMeal) ?? 0) + weight);
    }),
  );
  return [...scores]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([id]) => id);
}

/** All US-labelled dishes — everyday American food counts as familiar. */
async function domesticRecipes(exclude: Set<string>): Promise<Recipe[]> {
  const lists = await Promise.all(US_AREAS.map((a) => mealsByArea(a)));
  const ids = [...new Set(lists.flat().map((m) => m.idMeal))].filter((id) => !exclude.has(id));
  return (await lookupMany(ids))
    .map((m) => parseMeal(m, Math.max(1, popularityLevel(m.strMeal ?? "", 1)) as 1 | 2))
    .filter((r) => r.category !== "Dessert");
}

/** Popular dishes + US dishes + dishes that use your ingredients, matched to your kitchen. */
async function candidatePool(items: UserItem[], includeKitchen: boolean): Promise<RecipeMatch[]> {
  const popular = await popularRecipes();
  const seen = new Set(popular.map((r) => r.id));
  const domestic = await domesticRecipes(seen);
  domestic.forEach((r) => seen.add(r.id));
  let extra: Recipe[] = [];
  if (includeKitchen && items.length) {
    const ids = (await kitchenCandidateIds(items, 30)).filter((id) => !seen.has(id));
    extra = (await lookupMany(ids))
      .map((m) => parseMeal(m, popularityLevel(m.strMeal ?? "", 0)))
      .filter((r) => r.category !== "Dessert");
  }
  return [...popular, ...domestic, ...extra].map((r) => matchToKitchen(r, items));
}

const haveRatio = (r: RecipeMatch) => r.have.length / Math.max(1, r.have.length + r.missing.length);

/** Recipes for the Discover tab: familiar dishes that use what you have, ranked. */
export async function recommendForKitchen(items: UserItem[]): Promise<RecipeMatch[]> {
  const pool = await candidatePool(items, true);
  const rank = (r: RecipeMatch) =>
    r.familiarity * 0.8 + (items.length ? haveRatio(r) * 6 + r.usesExpiring.length * 3 + Math.min(r.have.length, 4) : 0);
  const pick = (list: RecipeMatch[], n: number) => {
    const usesKitchen = items.length ? list.filter((r) => r.have.length > 0) : list;
    const familiar = usesKitchen.filter((r) => r.familiarity >= MIN_FAMILIARITY);
    const chosen = familiar.length >= 8 ? familiar : usesKitchen.length >= 8 ? usesKitchen : list;
    return chosen.sort((a, b) => rank(b) - rank(a)).slice(0, n);
  };
  // Keep both regions well stocked so the Domestic/International filter always has options.
  const domestic = pick(pool.filter((r) => regionOf(r.area) === "domestic"), 24);
  const rest = pick(pool.filter((r) => regionOf(r.area) !== "domestic"), 48);
  return [...domestic, ...rest].sort((a, b) => rank(b) - rank(a));
}

export type IngredientSearch = { results: (RecipeMatch & { hits: string[] })[]; unknown: string[] };

/** "Use it up": recipes that use as many of the chosen ingredients as possible. */
export async function searchByIngredients(terms: string[], items: UserItem[]): Promise<IngredientSearch> {
  const catalog = await ingredientNames();
  const wanted = [...new Set(terms.map((t) => t.trim()).filter(Boolean))].slice(0, 6);
  const unknown: string[] = [];
  const scores = new Map<string, number>();
  await Promise.all(
    wanted.map(async (term) => {
      const names = mealdbNamesFor(term, catalog);
      if (!names.length) return unknown.push(term);
      const ids = new Set<string>();
      for (const n of names) (await mealsByIngredient(n)).forEach((m) => ids.add(m.idMeal));
      ids.forEach((id) => scores.set(id, (scores.get(id) ?? 0) + 1));
    }),
  );
  const ids = [...scores].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([id]) => id);
  const results = (await lookupMany(ids))
    .map((m) => parseMeal(m, popularityLevel(m.strMeal ?? "", 0)))
    .filter((r) => r.category !== "Dessert")
    .map((r) => {
      const match = matchToKitchen(r, items);
      const hits = wanted.filter((w) => r.ingredients.some((i) => itemMatches(w, i.name)));
      return { ...match, hits };
    })
    .filter((r) => r.hits.length > 0)
    .sort((a, b) => b.hits.length - a.hits.length || b.familiarity - a.familiarity || a.minutes - b.minutes);
  return { results, unknown };
}

export type PlanDay = { day: string; recipe: RecipeMatch };
export type MealPlan = {
  goal: DietGoal;
  budget: number;
  prefer: boolean;
  seed: number;
  days: PlanDay[];
  total: number;
  overBudget: boolean;
};

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** 7 familiar dinners that fit the diet goal and (as best we can) the weekly budget. */
export async function buildMealPlan(
  opts: { goal: DietGoal; budget: number; prefer: boolean; seed: number },
  items: UserItem[],
): Promise<MealPlan> {
  const { goal, budget, prefer, seed } = opts;
  const rand = seeded(seed);
  const pool = await candidatePool(items, prefer);

  const scored = pool
    .map((r) => {
      const d = dietScore(r, goal);
      const kitchen = prefer ? haveRatio(r) * 4 + r.usesExpiring.length * 2 : 0;
      const familiarityPenalty = r.familiarity < MIN_FAMILIARITY ? 4 : 0;
      return {
        r: { ...r, diet: d.note },
        s:
          d.score +
          r.familiarity * 1.2 +
          kitchen -
          r.toBuy * 0.15 -
          familiarityPenalty -
          r.hardToFind.length * 1.5 +
          rand() * 2,
      };
    })
    .filter((x) => Number.isFinite(x.s))
    .sort((a, b) => b.s - a.s);

  // Greedy pick with variety: at most 2 per category, and no near-duplicate names.
  const picked: typeof scored = [];
  const perCat = new Map<string, number>();
  const firstWord = (n: string) => n.toLowerCase().split(/\s+/).slice(-1)[0];
  for (const x of scored) {
    if (picked.length === 7) break;
    const n = perCat.get(x.r.category) ?? 0;
    if (n >= 2 || picked.some((p) => firstWord(p.r.name) === firstWord(x.r.name))) continue;
    picked.push(x);
    perCat.set(x.r.category, n + 1);
  }
  for (const x of scored) if (picked.length < 7 && !picked.includes(x)) picked.push(x);

  // Budget pass: swap the priciest pick for the best cheaper unused option.
  const total = () => picked.reduce((s, x) => s + x.r.toBuy, 0);
  for (let guard = 0; guard < 14 && total() > budget; guard++) {
    const priciest = picked.reduce((m, x) => (x.r.toBuy > m.r.toBuy ? x : m), picked[0]);
    const swap = scored.find((x) => !picked.includes(x) && x.r.toBuy < priciest.r.toBuy);
    if (!swap) break;
    picked[picked.indexOf(priciest)] = swap;
  }

  const t = Math.round(total() * 100) / 100;
  return {
    goal,
    budget,
    prefer,
    seed,
    days: picked.slice(0, 7).map((x, i) => ({ day: DAYS[i], recipe: x.r })),
    total: t,
    overBudget: t > budget,
  };
}
