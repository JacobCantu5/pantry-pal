// Saves the recipes the no-login demo uses, so they load instantly and don't depend on the recipe service.
// Refresh with: node scripts/build-demo-recipes.mjs
import { writeFile } from "node:fs/promises";
import { mealdbNamesFor, POPULAR_TERMS, popularityLevel, US_AREAS } from "../src/lib/recipes.ts";

const BASE = "https://www.themealdb.com/api/json/v1/1";
const KITCHEN = ["Spinach", "Chicken breast", "Strawberries", "Bananas", "Milk", "Bell peppers", "Eggs", "Ground beef", "Black beans", "Rice"];

async function get(path) {
  for (let tries = 0; ; tries++) {
    const res = await fetch(`${BASE}/${path}`);
    if (res.ok) return (await res.json()).meals ?? [];
    if (tries === 4) throw new Error(`TheMealDB ${res.status} for ${path}`);
    await new Promise((r) => setTimeout(r, 1500 * (tries + 1)));
  }
}
async function each(list, fn, workers = 6) {
  const queue = [...list];
  await Promise.all(Array.from({ length: workers }, async () => { while (queue.length) await fn(queue.shift()); }));
}

const meals = new Map(); // id -> [level, meal]
const add = (m, level) => m.strCategory !== "Dessert" && !meals.has(m.idMeal) && meals.set(m.idMeal, [level, m]);

await each(POPULAR_TERMS, async (t) => (await get(`search.php?s=${encodeURIComponent(t)}`)).forEach((m) => add(m, popularityLevel(m.strMeal, 1))));

const wanted = new Map(); // id -> lowest familiarity level
await each(US_AREAS, async (a) => (await get(`filter.php?a=${encodeURIComponent(a)}`)).forEach((m) => wanted.set(m.idMeal, 1)));
const catalog = (await get("list.php?i=list")).map((m) => m.strIngredient).filter(Boolean);
const scores = new Map();
await each(new Set(KITCHEN.flatMap((k) => mealdbNamesFor(k, catalog))), async (n) => {
  for (const m of await get(`filter.php?i=${encodeURIComponent(n.replace(/ /g, "_"))}`)) scores.set(m.idMeal, (scores.get(m.idMeal) ?? 0) + 1);
});
[...scores].sort((a, b) => b[1] - a[1]).slice(0, 60).forEach(([id]) => wanted.has(id) || wanted.set(id, 0));
await each([...wanted].filter(([id]) => !meals.has(id)), async ([id, min]) => {
  const [m] = await get(`lookup.php?i=${id}`);
  if (m) add(m, Math.max(min, popularityLevel(m.strMeal, min)));
});

// Keep only what the app reads, without the empty ingredient slots.
const KEEP = /^(idMeal|strMeal|strMealThumb|strCategory|strArea|strSource|strYoutube|strInstructions|strIngredient\d+|strMeasure\d+)$/;
const out = [...meals.values()]
  .sort((a, b) => Number(a[1].idMeal) - Number(b[1].idMeal))
  .map(([level, m]) => [level, Object.fromEntries(Object.entries(m).filter(([k, v]) => KEEP.test(k) && typeof v === "string" && v.trim()))]);
await writeFile(new URL("../src/lib/demo/recipes.json", import.meta.url), JSON.stringify(out) + "\n");
console.log(`${out.length} recipes saved`);
