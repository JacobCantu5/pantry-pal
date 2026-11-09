import { ingredientNames, lookupMany, mealsByCategory, mealsByIngredient } from "./mealdb";
import {
  DIET_CATEGORIES,
  dietScore,
  matchToKitchen,
  mealdbNamesFor,
  parseMeal,
  sample,
  seeded,
  type DietGoal,
  type RecipeMatch,
  type UserItem,
} from "./recipes";

const FALLBACK_CATEGORIES = ["Chicken", "Vegetarian", "Pasta", "Seafood", "Beef"];

/** Candidate meal IDs that use your ingredients, scored by overlap (urgent items count double). */
async function kitchenCandidates(items: UserItem[], limit: number): Promise<string[]> {
  const catalog = await ingredientNames();
  const ordered = [...items].sort((a, b) => Number(b.urgent) - Number(a.urgent));
  const searches = new Map<string, number>(); // mealdb ingredient -> weight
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

async function categoryCandidates(categories: string[], perCategory: number, seed: number): Promise<string[]> {
  const rand = seeded(seed);
  const lists = await Promise.all(categories.map((c) => mealsByCategory(c)));
  return lists.flatMap((l) => sample(l, perCategory, rand).map((m) => m.idMeal));
}

/** Recipes for the Recipes page, ranked by how much of your kitchen they use. */
export async function recommendForKitchen(items: UserItem[]): Promise<RecipeMatch[]> {
  let ids = items.length ? await kitchenCandidates(items, 36) : [];
  if (ids.length < 12) ids = [...new Set([...ids, ...(await categoryCandidates(FALLBACK_CATEGORIES, 6, 7))])];
  const meals = (await lookupMany(ids)).map(parseMeal).filter((r) => r.category !== "Dessert");
  return meals
    .map((r) => matchToKitchen(r, items))
    .sort(
      (a, b) =>
        b.usesExpiring.length - a.usesExpiring.length ||
        b.have.length / Math.max(1, b.have.length + b.missing.length) -
          a.have.length / Math.max(1, a.have.length + a.missing.length) ||
        a.minutes - b.minutes,
    );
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

/** 7 dinners that fit the diet goal and (as best we can) the weekly budget. */
export async function buildMealPlan(
  opts: { goal: DietGoal; budget: number; prefer: boolean; seed: number },
  items: UserItem[],
): Promise<MealPlan> {
  const { goal, budget, prefer, seed } = opts;
  const rand = seeded(seed);

  const pools = await Promise.all([
    categoryCandidates(DIET_CATEGORIES[goal], 7, seed),
    prefer && items.length ? kitchenCandidates(items, 16) : Promise.resolve([]),
  ]);
  const ids = [...new Set(pools.flat())];
  const recipes = (await lookupMany(ids)).map(parseMeal).map((r) => matchToKitchen(r, items));

  const scored = recipes
    .map((r) => {
      const d = dietScore(r, goal);
      const haveRatio = r.have.length / Math.max(1, r.have.length + r.missing.length);
      const kitchen = prefer ? haveRatio * 4 + r.usesExpiring.length * 2 : 0;
      return { r: { ...r, diet: d.note }, s: d.score + kitchen - r.toBuy * 0.15 + rand() * 0.5 };
    })
    .filter((x) => Number.isFinite(x.s))
    .sort((a, b) => b.s - a.s);

  // Greedy pick with variety: at most 2 per category.
  const picked: typeof scored = [];
  const perCat = new Map<string, number>();
  for (const x of scored) {
    if (picked.length === 7) break;
    const n = perCat.get(x.r.category) ?? 0;
    if (n >= 2) continue;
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
