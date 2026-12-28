import type { RawMeal } from "@/lib/mealdb";
import { parseMeal, type Recipe } from "@/lib/recipes";

type Snapshot = [level: 0 | 1 | 2, meal: RawMeal][];
let loaded: Promise<Snapshot> | null = null;
/** Loaded on first use, so real accounts never pay for it. Built by scripts/build-demo-recipes.mjs. */
const snapshot = () => (loaded ??= import("./recipes.json").then((m) => m.default as unknown as Snapshot));

/** The demo's recipes (from TheMealDB), ready to match against the visitor's kitchen. */
export async function demoRecipes(): Promise<Recipe[]> {
  return (await snapshot()).map(([level, meal]) => parseMeal(meal, level));
}
