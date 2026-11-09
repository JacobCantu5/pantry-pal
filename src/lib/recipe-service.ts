// Recipe sourcing. Spoonacular (thousands of food sites) is the main source; TheMealDB is the
// automatic fallback when no key is set or the free daily allowance has run out.
import { ingredientNames, lookupMany, mealsByArea, mealsByIngredient, searchMeals } from "./mealdb";
import { nutrientNote, searchRecipes, spoonacularEnabled, toRecipe, type SearchParams, type SpRecipe } from "./spoonacular";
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
const SP_US_CUISINES = "American,Southern,Cajun";

const haveRatio = (r: RecipeMatch) => r.have.length / Math.max(1, r.have.length + r.missing.length);

/** "How many of mine it uses": most of your ingredients first, then fewest to buy, then familiar/popular. */
function kitchenScore(r: RecipeMatch): number {
  return (
    r.have.length * 3 -
    r.missing.length +
    r.usesExpiring.length * 2 +
    r.familiarity * 0.5 +
    Math.log10(r.likes + 1) * 0.75 -
    r.hardToFind.length * 1.5
  );
}

/** Items that aren't searchable ingredients. */
const NOT_INGREDIENTS = new Set(["leftovers", "leftover", "takeout", "snacks", "misc"]);

/** Your item names, expiring-first, deduped. */
function kitchenTerms(items: UserItem[], max: number): string[] {
  const seen = new Set<string>(NOT_INGREDIENTS);
  return [...items]
    .sort((a, b) => Number(b.urgent) - Number(a.urgent))
    .map((i) => i.name.trim())
    .filter((n) => n && !seen.has(n.toLowerCase()) && seen.add(n.toLowerCase()))
    .slice(0, max);
}

async function trySpoonacular<T>(fn: () => Promise<T>): Promise<T | null> {
  if (!spoonacularEnabled()) return null;
  try {
    return await fn();
  } catch (e) {
    console.error("[spoonacular] falling back to TheMealDB:", e instanceof Error ? e.message : e);
    return null;
  }
}

/**
 * Search by ingredients, widening if too few results: all terms → top 3 → top 1.
 * (A recipe rarely contains every one of 6+ ingredients.)
 */
async function spByIngredients(terms: string[], extra: SearchParams, want: number): Promise<SpRecipe[]> {
  const seen = new Map<number, SpRecipe>();
  const attempts = [...new Set([terms.length, Math.min(3, terms.length), 1])].filter((n) => n > 0);
  for (const n of attempts) {
    const res = await searchRecipes({ sort: "max-used-ingredients", ...extra, includeIngredients: terms.slice(0, n).join(",") });
    res.forEach((r) => seen.has(r.id) || seen.set(r.id, r));
    if (seen.size >= want) break;
  }
  return [...seen.values()];
}

// ---------------------------------------------------------------- TheMealDB fallback

async function popularRecipes(): Promise<Recipe[]> {
  const lists = await Promise.all(POPULAR_TERMS.map((t) => searchMeals(t)));
  const seen = new Map<string, Recipe>();
  for (const raw of lists.flat()) {
    const r = parseMeal(raw, popularityLevel(raw.strMeal ?? "", 1));
    if (r.category !== "Dessert" && !seen.has(r.id)) seen.set(r.id, r);
  }
  return [...seen.values()];
}

async function kitchenCandidateIds(items: UserItem[], limit: number): Promise<string[]> {
  const catalog = await ingredientNames();
  const ordered = [...items].sort((a, b) => Number(b.urgent) - Number(a.urgent));
  const searches = new Map<string, number>();
  for (const it of ordered) {
    for (const n of mealdbNamesFor(it.name, catalog)) searches.set(n, Math.max(searches.get(n) ?? 0, it.urgent ? 2 : 1));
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

async function domesticRecipes(exclude: Set<string>): Promise<Recipe[]> {
  const lists = await Promise.all(US_AREAS.map((a) => mealsByArea(a)));
  const ids = [...new Set(lists.flat().map((m) => m.idMeal))].filter((id) => !exclude.has(id));
  return (await lookupMany(ids))
    .map((m) => parseMeal(m, Math.max(1, popularityLevel(m.strMeal ?? "", 1)) as 1 | 2))
    .filter((r) => r.category !== "Dessert");
}

async function mealdbPool(items: UserItem[], includeKitchen: boolean): Promise<RecipeMatch[]> {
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

// ---------------------------------------------------------------- Discover

export async function recommendForKitchen(items: UserItem[]): Promise<RecipeMatch[]> {
  const sp = await trySpoonacular(async () => {
    const terms = kitchenTerms(items, 6);
    // Two angles on your kitchen: "uses the most of my items" + "popular dishes using my items".
    const [mostUsed, popular, us] = terms.length
      ? await Promise.all([
          spByIngredients(terms, { number: 20 }, 12),
          spByIngredients(terms, { number: 20, sort: "popularity" }, 12),
          spByIngredients(terms, { number: 12, sort: "popularity", cuisine: SP_US_CUISINES }, 6),
        ])
      : await Promise.all([
          searchRecipes({ sort: "popularity", number: 30 }),
          Promise.resolve([] as SpRecipe[]),
          searchRecipes({ sort: "popularity", number: 15, cuisine: SP_US_CUISINES }),
        ]);
    const usIds = new Set(us.map((r) => r.id));
    const byId = new Map<number, SpRecipe>();
    [...mostUsed, ...popular, ...us].forEach((r) => byId.set(r.id, r));
    return [...byId.values()].map((s) => {
      const r = toRecipe(s);
      if (usIds.has(s.id) && regionOf(r.area) !== "domestic") r.area = "American";
      return matchToKitchen(r, items);
    });
  });
  if (sp && sp.length >= 6) return sp.sort((a, b) => kitchenScore(b) - kitchenScore(a));

  // TheMealDB fallback
  const pool = await mealdbPool(items, true);
  const pick = (list: RecipeMatch[], n: number) => {
    const usesKitchen = items.length ? list.filter((r) => r.have.length > 0) : list;
    const familiar = usesKitchen.filter((r) => r.familiarity >= MIN_FAMILIARITY);
    const chosen = familiar.length >= 8 ? familiar : usesKitchen.length >= 8 ? usesKitchen : list;
    return chosen.sort((a, b) => kitchenScore(b) - kitchenScore(a)).slice(0, n);
  };
  const domestic = pick(pool.filter((r) => regionOf(r.area) === "domestic"), 24);
  const rest = pick(pool.filter((r) => regionOf(r.area) !== "domestic"), 48);
  return [...domestic, ...rest].sort((a, b) => kitchenScore(b) - kitchenScore(a));
}

// ---------------------------------------------------------------- Use it up

export type IngredientSearch = { results: (RecipeMatch & { hits: string[] })[]; unknown: string[] };

const byHits = (a: RecipeMatch & { hits: string[] }, b: RecipeMatch & { hits: string[] }) =>
  b.hits.length - a.hits.length || a.missing.length - b.missing.length || kitchenScore(b) - kitchenScore(a);

export async function searchByIngredients(terms: string[], items: UserItem[]): Promise<IngredientSearch> {
  const wanted = [...new Set(terms.map((t) => t.trim()).filter(Boolean))].slice(0, 6);
  const withHits = (r: Recipe) => ({
    ...matchToKitchen(r, items),
    hits: wanted.filter((w) => r.ingredients.some((i) => itemMatches(w, i.name))),
  });

  const sp = await trySpoonacular(async () => {
    const [mostUsed, popular] = await Promise.all([
      spByIngredients(wanted, { number: 20 }, 12),
      spByIngredients(wanted, { number: 15, sort: "popularity" }, 8),
    ]);
    const byId = new Map<number, SpRecipe>();
    [...mostUsed, ...popular].forEach((r) => byId.set(r.id, r));
    return [...byId.values()].map(toRecipe);
  });
  if (sp && sp.length) {
    const results = sp.map(withHits).filter((r) => r.hits.length > 0);
    // Spoonacular understands loose names our matcher may miss; keep its results if ours filtered all out.
    return { results: (results.length ? results : sp.map((r) => ({ ...withHits(r), hits: wanted.slice(0, 1) }))).sort(byHits), unknown: [] };
  }

  // TheMealDB fallback
  const catalog = await ingredientNames();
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
    .map(withHits)
    .filter((r) => r.hits.length > 0)
    .sort(byHits);
  return { results, unknown };
}

// ---------------------------------------------------------------- Weekly meal plan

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

const GOAL_PARAMS: Record<DietGoal, SearchParams> = {
  "high-protein": { minProtein: 30, sort: "popularity" },
  "low-carb": { maxCarbs: 25, sort: "popularity" },
  vegetarian: { diet: "vegetarian", sort: "popularity" },
  "nutrient-dense": { minFiber: 6, sort: "healthiness" },
  balanced: { sort: "popularity" },
};

function spDietNote(s: SpRecipe, goal: DietGoal): string | null {
  if (goal === "high-protein") {
    const g = nutrientNote(s, "Protein");
    return g ? `${g}g protein/serving` : null;
  }
  if (goal === "low-carb") {
    const g = nutrientNote(s, "Carbohydrates");
    return g !== null ? `${g}g carbs/serving` : null;
  }
  if (goal === "nutrient-dense") {
    const g = nutrientNote(s, "Fiber");
    return g ? `${g}g fiber/serving` : null;
  }
  return null;
}

export async function buildMealPlan(
  opts: { goal: DietGoal; budget: number; prefer: boolean; seed: number },
  items: UserItem[],
): Promise<MealPlan> {
  const { goal, budget, prefer, seed } = opts;
  const rand = seeded(seed);

  // Spoonacular filters by real nutrition; pages through results so "Shuffle" gives new dinners.
  const sp = await trySpoonacular(async () => {
    const res = await searchRecipes({ ...GOAL_PARAMS[goal], number: 30, offset: (seed % 4) * 30 });
    return res.map((s) => ({ ...matchToKitchen(toRecipe(s), items), diet: spDietNote(s, goal) ?? undefined }));
  });
  const fromSp = !!sp && sp.length >= 7;
  const pool: RecipeMatch[] = fromSp ? sp : await mealdbPool(items, prefer);

  const scored = pool
    .map((r) => {
      const d = dietScore(r, goal);
      // Spoonacular already applied real nutrient filters, so our ingredient heuristic counts for less.
      const diet = fromSp ? (Number.isFinite(d.score) ? d.score * 0.3 : -Infinity) : d.score;
      const kitchen = prefer ? haveRatio(r) * 4 + r.usesExpiring.length * 2 : 0;
      return {
        r: { ...r, diet: r.diet ?? d.note },
        s:
          diet +
          r.familiarity * 1.2 +
          Math.log10(r.likes + 1) +
          kitchen -
          r.toBuy * 0.15 -
          (r.familiarity < MIN_FAMILIARITY ? 4 : 0) -
          r.hardToFind.length * 1.5 +
          rand() * 2,
      };
    })
    .filter((x) => Number.isFinite(x.s))
    .sort((a, b) => b.s - a.s);

  // Greedy pick with variety: at most 2 per category, and no near-duplicate names.
  const picked: typeof scored = [];
  const perCat = new Map<string, number>();
  const lastWord = (n: string) => n.toLowerCase().split(/\s+/).slice(-1)[0];
  for (const x of scored) {
    if (picked.length === 7) break;
    const cat = fromSp ? lastWord(x.r.name) : x.r.category;
    const n = perCat.get(cat) ?? 0;
    if (n >= 2 || picked.some((p) => lastWord(p.r.name) === lastWord(x.r.name))) continue;
    picked.push(x);
    perCat.set(cat, n + 1);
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
