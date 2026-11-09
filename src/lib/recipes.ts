// Pure recipe logic shared by the Recipes page and the meal-plan API.
// TheMealDB has no cook times, tools, prices or nutrition, so these are
// transparent estimates derived from each recipe's instructions and ingredients.

import type { RawMeal } from "./mealdb";

export type Tier = "basic" | "medium" | "difficult";
export type DietGoal = "high-protein" | "nutrient-dense" | "low-carb" | "vegetarian" | "balanced";

export const TIERS: { key: Tier; title: string; blurb: string; chip: string }[] = [
  { key: "basic", title: "Basic", blurb: "About 30 minutes or less with everyday pans and pots.", chip: "bg-mint" },
  { key: "medium", title: "Medium", blurb: "Up to about an hour, or needs one specialty tool.", chip: "bg-sunflower" },
  { key: "difficult", title: "Difficult", blurb: "Long cooks, many steps, or specialty equipment.", chip: "bg-tomato" },
];

export const DIET_GOALS: { key: DietGoal; label: string; note: string }[] = [
  { key: "high-protein", label: "High protein", note: "Meat, fish, eggs, beans and lentils first" },
  { key: "nutrient-dense", label: "Nutrient-dense", note: "Lots of vegetables, legumes and whole foods" },
  { key: "low-carb", label: "Low carb", note: "Light on pasta, rice, bread and sugar" },
  { key: "vegetarian", label: "Vegetarian", note: "No meat or fish" },
  { key: "balanced", label: "Balanced", note: "A bit of everything" },
];

export type Ingredient = { name: string; measure: string };

export type Provider = "mealdb" | "spoonacular";

export type Recipe = {
  id: string; // TheMealDB id, or "sp-<id>" for Spoonacular
  provider: Provider;
  name: string;
  thumb: string;
  category: string;
  area: string;
  url: string; // original source site
  mealdbUrl: string; // backup page (TheMealDB or Spoonacular)
  sourceName: string | null; // e.g. "Foodista", "BBC Good Food"
  youtube: string | null;
  likes: number; // popularity signal (Spoonacular likes; 0 for TheMealDB)
  perServing: number | null; // real price per serving in $ (Spoonacular)
  servings: number | null;
  ingredients: Ingredient[];
  minutes: number;
  overnight: boolean;
  tools: string[];
  specialTools: string[];
  steps: number;
  tier: Tier;
  popular: boolean; // a well-known, everyday dish
  hardToFind: string[]; // specialty ingredients most stores don't stock
  hardSteps: string[]; // involved techniques (deep-frying, proving dough…)
  familiarity: number; // 0–10, higher = more familiar and easier to shop for
};

export type RecipeMatch = Recipe & {
  have: string[]; // recipe ingredients you already own
  missing: string[]; // non-staple ingredients you'd need to buy
  usesExpiring: string[]; // your items that expire within a week
  toBuy: number; // estimated $ for missing ingredients
  diet?: string; // short diet highlight
};

export type UserItem = { name: string; urgent: boolean; expires_on?: string | null };

export type Region = "all" | "domestic" | "international";
/** TheMealDB labels US dishes "United States"; Spoonacular uses American / Southern / Cajun. */
export const US_AREAS = ["United States", "American", "Southern", "Cajun"];
export function regionOf(area: string): Exclude<Region, "all"> | null {
  if (!area || area === "Unknown") return null;
  return US_AREAS.includes(area) ? "domestic" : "international";
}

/** Resize a recipe photo URL for either provider. */
export function imageUrl(thumb: string, size: "small" | "medium" | "large"): string {
  if (!thumb) return "";
  if (thumb.includes("spoonacular.com")) {
    const dims = { small: "240x150", medium: "556x370", large: "636x393" }[size];
    return thumb.replace(/-\d+x\d+(\.\w+)$/, `-${dims}$1`);
  }
  return `${thumb}/${size}`;
}

// ---------- name normalising + matching ----------

const singular = (t: string) =>
  t.endsWith("ies") ? `${t.slice(0, -3)}y` : t.endsWith("oes") ? t.slice(0, -2) : t.endsWith("s") && !t.endsWith("ss") ? t.slice(0, -1) : t;

export const tokens = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map(singular);

/** Common names in the app → TheMealDB ingredient names. */
const ALIASES: Record<string, string[]> = {
  "ground beef": ["minced beef", "beef"],
  mince: ["minced beef"],
  berry: ["strawberries", "blueberries", "raspberries"],
  berries: ["strawberries", "blueberries", "raspberries"],
  "baby spinach": ["spinach"],
  "sharp cheddar": ["cheddar cheese"],
  cheddar: ["cheddar cheese"],
  "whole milk": ["milk"],
  sourdough: ["bread"],
  "greek yogurt": ["greek yogurt", "yogurt"],
};

/** Ingredients most kitchens already have — never counted as missing. */
const STAPLES = new Set(
  ["salt", "pepper", "black pepper", "water", "oil", "olive oil", "vegetable oil", "sunflower oil", "sugar", "caster sugar", "plain flour", "flour", "ice", "boiling water", "cold water", "sea salt", "salt pepper"].map(
    (s) => tokens(s).join(" "),
  ),
);
export const isStaple = (ingredient: string) => STAPLES.has(tokens(ingredient).join(" "));

const contains = (big: string[], small: string[]) => small.length > 0 && small.every((t) => big.includes(t));

/** Does a user's item satisfy a recipe ingredient? Word-level, so "egg" ≠ "eggplant". */
export function itemMatches(itemName: string, ingredient: string): boolean {
  const ing = tokens(ingredient);
  const candidates = [itemName, ...(ALIASES[itemName.toLowerCase().trim()] ?? [])].map(tokens);
  return candidates.some((c) => contains(ing, c) || contains(c, ing));
}

/** Pick the TheMealDB ingredient name(s) to search for a user's item. */
export function mealdbNamesFor(itemName: string, catalog: string[]): string[] {
  const wanted = ALIASES[itemName.toLowerCase().trim()] ?? [itemName];
  const out = new Set<string>();
  for (const w of wanted) {
    const wt = tokens(w).join(" ");
    const exact = catalog.find((c) => tokens(c).join(" ") === wt);
    if (exact) {
      out.add(exact);
      continue;
    }
    const partial = catalog
      .filter((c) => contains(tokens(c), tokens(w)))
      .sort((a, b) => a.length - b.length)[0];
    if (partial) out.add(partial);
  }
  return [...out].slice(0, 2);
}

// ---------- parsing + difficulty estimate ----------

const WORD_NUM: Record<string, number> = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  fifteen: 15, twenty: 20, thirty: 30, forty: 40, "forty-five": 45, sixty: 60,
};

/** Sum the explicit cooking/resting durations mentioned in the instructions. */
function cookingMinutes(text: string): number {
  const re = /(\d+(?:\.\d+)?|\b(?:a|an|one|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty|thirty|forty-five|forty|sixty)\b)(?:\s*(?:-|–|to)\s*(\d+(?:\.\d+)?))?\s*(?:more\s+|further\s+|extra\s+)?(hours?|hrs?|h\b|minutes?|mins?)/gi;
  let total = 0;
  for (const m of text.matchAll(re)) {
    const first = /\d/.test(m[1]) ? parseFloat(m[1]) : WORD_NUM[m[1].toLowerCase()] ?? 0;
    const value = m[2] ? parseFloat(m[2]) : first; // ranges: take the upper bound
    const minutes = /^h/i.test(m[3]) ? value * 60 : value;
    total += Math.min(minutes, 360);
  }
  if (/half an hour/i.test(text)) total += 30;
  return total;
}

const TOOLS: { label: string; re: RegExp; special: boolean }[] = [
  { label: "Oven", re: /\boven\b(?!\s*proof)/i, special: false },
  { label: "Frying pan", re: /\b(frying pan|skillet|fry pan|pan)\b/i, special: false },
  { label: "Saucepan", re: /\b(saucepan|pot|casserole|dutch pot|dutch oven)\b/i, special: false },
  { label: "Baking tray", re: /\b(baking (tray|sheet|dish)|roasting tin|roasting pan|oven dish)\b/i, special: false },
  { label: "Grill/broiler", re: /\b(grill|broil)/i, special: false },
  { label: "Blender", re: /\b(blender|blitz|liquidi[sz]e)/i, special: true },
  { label: "Food processor", re: /\bfood processor\b/i, special: true },
  { label: "Electric mixer", re: /\b(stand mixer|electric mixer|hand mixer|electric whisk|mixer)\b/i, special: true },
  { label: "Slow cooker", re: /\b(slow cooker|crock ?pot)\b/i, special: true },
  { label: "Pressure cooker", re: /\b(pressure cooker|instant pot)\b/i, special: true },
  { label: "Deep fryer", re: /\b(deep[- ]?fr(y|ier|yer)|deep[- ]fat)/i, special: true },
  { label: "Thermometer", re: /\bthermometer\b/i, special: true },
  { label: "Rolling pin", re: /\brolling pin\b|\broll (it |the dough )?out\b/i, special: true },
  { label: "Wok", re: /\bwok\b/i, special: true },
  { label: "Baking tin", re: /\b(springform|loaf tin|cake tin|tart tin|muffin tin|flan tin|bundt|ramekin|pie dish)/i, special: true },
  { label: "Piping bag", re: /\bpiping bag\b/i, special: true },
  { label: "Mortar & pestle", re: /\b(mortar|pestle)\b/i, special: true },
  { label: "Steamer", re: /\bsteamer\b/i, special: true },
  { label: "BBQ", re: /\b(barbecue|bbq)\b/i, special: true },
];

// ---------- familiarity: popular dishes, easy-to-find ingredients, simple techniques ----------

/** Well-known everyday dishes. A recipe named after one of these is a "familiar favorite". */
const CORE_DISHES = [
  "Lasagne", "Lasagna", "Bolognese", "Carbonara", "Alfredo", "Mac and Cheese", "Macaroni Cheese", "Meatballs",
  "Pizza", "Spaghetti", "Chicken Curry", "Tikka Masala", "Butter Chicken", "Chilli con Carne", "Chili", "Taco",
  "Burrito", "Fajita", "Enchilada", "Quesadilla", "Burger", "Fried Rice", "Stir Fry", "Stir-fry", "Teriyaki",
  "Kung Pao", "Sweet and Sour", "Pad Thai", "Shepherd", "Cottage Pie", "Fish Pie", "Fish and Chips",
  "Roast Chicken", "Beef Stew", "Chicken Stew", "Chowder", "Pork Chop", "Ribs", "Wings", "Pancakes",
  "Omelette", "French Toast", "Risotto", "Pot Pie", "Jambalaya", "Gumbo", "Chicken Parm", "Fish Tacos",
  "Chicken Noodle Soup", "Tomato Soup", "Caesar", "Grilled Cheese", "Club Sandwich", "Steak", "Salmon",
];
/** Broad searches that widen the pool (only lightly favored). */
const BROAD_TERMS = ["Chilli", "Noodle", "Soup", "Casserole", "Sandwich", "Breakfast", "Salad", "Curry", "Pasta", "Pie"];

export const POPULAR_TERMS = [...new Set([...CORE_DISHES, ...BROAD_TERMS])];

/** 2 = named after a core everyday dish, 1 = found via a broad search, 0 = neither. */
export function popularityLevel(name: string, fallback: 0 | 1): 0 | 1 | 2 {
  const n = name.toLowerCase();
  return CORE_DISHES.some((d) => n.includes(d.toLowerCase())) ? 2 : fallback;
}

/** Specialty ingredients that are hard to find in a typical US grocery store. */
const HARD_TO_FIND = /\b(sumac|za'?atar|saffron|asafoetida|hing|galangal|kaffir|makrut|fenugreek|methi|dashi|bonito|kombu|gochugaru|tamarind|pomegranate molasses|shrimp paste|belacan|palm sugar|jaggery|ras el hanout|berbere|juniper|curry leaves|nigella|kalonji|black cardamom|pandan|shaoxing|doubanjiang|chinese black vinegar|sichuan pepper|preserved lemon|rose ?water|orange blossom|duck fat|goose fat|suet|black treacle|treacle|mixed spice|kecap manis|ajwain|amchur|mace|dried lime|urfa|aleppo|piment d'espelette|wakame|labneh|quail|rabbit|venison|oxtail|tripe|octopus|monkfish|bacalao|salt cod|morcilla|guanciale|lardo|taleggio|cavolo nero|celeriac|kohlrabi|samphire|sorrel|chervil|lovage|summer savory|liège syrup|stroop)\b|\b(lamb |pork |ox )?kidneys?\b(?! beans?)/i;

/** Involved techniques that make a recipe harder for everyday cooks. */
const HARD_PROCESSES: { label: string; re: RegExp }[] = [
  { label: "Deep-frying", re: /\bdeep[- ]?fr(y|ied|ying)\b|\bdeep[- ]fat\b|\bhot oil.{0,20}(180|350)/i },
  { label: "Proving dough", re: /\b(prove|proof|rise)\b.{0,40}\b(dough|until doubled|doubled in size)/i },
  { label: "Kneading", re: /\bknead/i },
  { label: "Overnight marinade", re: /\bmarinate\b.{0,40}\bovernight\b|\bovernight\b.{0,40}\bmarinate/i },
  { label: "Homemade pastry", re: /\b(make|making) (the )?(pastry|dough)\b|\brub (the )?butter into\b/i },
  { label: "Blind baking", re: /\bblind[- ]bake/i },
  { label: "Confit", re: /\bconfit\b/i },
  { label: "Flambé", re: /\bflamb/i },
  { label: "Tempering", re: /\btemper(ing)? (the )?(chocolate|eggs?|spices)\b/i },
  { label: "Smoking/curing", re: /\b(smoke|smoking|cure|curing)\b.{0,30}\b(meat|fish|salmon|pork|hours)\b/i },
  { label: "Homemade stock", re: /\bmake (the|a|your own) stock\b|\bfor the stock\b/i },
];

/** Organ meats and regional specialties that are less common in US home kitchens. */
const NICHE_NAME = /\b(bitterballen|snert|haggis|kidney|liver|tripe|liège|pierogi+|stamppot|kedgeree|black pudding|brawn|faggots|jellied|blood|offal|sweetbread)\b/i;
const REGIONAL_NAME = /\b(belgian|dutch|croatian|tunisian|kenyan|malaysian|polish|portuguese|russian|ukrainian|egyptian|moroccan|algerian|filipino|syrian|slovakian|norwegian|uruguayan|venezuelan|scotch)\b/i;

/** Familiarity 0–10: popular dish, easy-to-find ingredients, simple techniques. */
function familiarityScore(r: Recipe, level: 0 | 1 | 2): number {
  let f = 5 + level * 1.75;
  f -= r.hardToFind.length * 1.75;
  f -= r.hardSteps.length;
  if (/\(.+\)/.test(r.name)) f -= 1; // translated titles are usually niche dishes
  if (NICHE_NAME.test(r.name)) f -= 2;
  if (REGIONAL_NAME.test(r.name)) f -= 1;
  if (r.ingredients.length > 14) f -= 1;
  if (r.ingredients.length <= 8) f += 0.5;
  return Math.max(0, Math.min(10, Math.round(f * 10) / 10));
}

/** Count steps from free text: paragraphs/lines, or ~2 sentences per step for one big paragraph. */
export function countSteps(text: string): number {
  const lines = text
    .split(/\r?\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 3 && !/^step\s*\d+[:.]?$/i.test(s));
  const sentences = text.split(/(?<=[.!])\s+(?=[A-Z])/).filter((s) => s.trim().length > 3).length;
  return lines.length > 1 ? lines.length : Math.max(1, Math.ceil(sentences / 2));
}

type BuildInput = Omit<
  Recipe,
  "minutes" | "overnight" | "tools" | "specialTools" | "steps" | "tier" | "popular" | "hardToFind" | "hardSteps" | "familiarity"
> & {
  instructions: string;
  equipment?: string[]; // explicit equipment list when the source provides one
  minutes?: number | null; // real total time when the source provides one
  steps?: number | null;
  level: 0 | 1 | 2;
};

/** Shared analysis for any provider: tools, techniques, difficulty tier and familiarity. */
export function buildRecipe(input: BuildInput): Recipe {
  const { instructions: text, equipment = [], level, minutes: realMinutes, steps: realSteps, ...rest } = input;
  const steps = realSteps ?? countSteps(text);
  // Trust a time in the title ("15-minute burgers"), then the source's time, then our estimate.
  const titled = rest.name.match(/(\d{1,3})[\s-]*min(ute)?s?\b/i);
  const estimated = Math.max(10, Math.round((5 + rest.ingredients.length + cookingMinutes(text)) / 5) * 5);
  const minutes = titled ? Number(titled[1]) : realMinutes && realMinutes > 0 ? realMinutes : estimated;
  const overnight = /\bovernight\b/i.test(text);

  const toolText = `${text}\n${equipment.join("\n")}`;
  const found = TOOLS.filter((t) => t.re.test(toolText));
  const tools = found.map((t) => t.label);
  const specialTools = found.filter((t) => t.special).map((t) => t.label);
  const hardToFind = [...new Set(rest.ingredients.map((i) => i.name).filter((n) => HARD_TO_FIND.test(n)))];
  const hardSteps = HARD_PROCESSES.filter((p) => p.re.test(text)).map((p) => p.label);

  // Difficulty score: time + specialty tools + involved techniques + size of the recipe.
  let score = minutes <= 40 ? 0 : minutes <= 75 ? 1 : minutes <= 120 ? 2 : 3;
  score += Math.min(specialTools.length, 2);
  score += Math.min(hardSteps.length, 2);
  if (rest.ingredients.length > 14) score += 1;
  if (steps > 12) score += 1;
  if (overnight) score += 1;
  const tier: Tier = score <= 1 ? "basic" : score === 2 ? "medium" : "difficult";

  const base: Recipe = {
    ...rest,
    minutes,
    overnight,
    tools,
    specialTools,
    steps,
    tier,
    popular: level === 2,
    hardToFind,
    hardSteps,
    familiarity: 0,
  };
  return { ...base, familiarity: familiarityScore(base, level) };
}

export function parseMeal(m: RawMeal, level: 0 | 1 | 2 = 0): Recipe {
  const ingredients: Ingredient[] = [];
  for (let i = 1; i <= 20; i++) {
    const name = (m[`strIngredient${i}`] ?? "").trim();
    if (name) ingredients.push({ name, measure: (m[`strMeasure${i}`] ?? "").trim() });
  }
  const id = m.idMeal ?? "";
  const mealdbUrl = `https://www.themealdb.com/meal/${id}`;
  return buildRecipe({
    id,
    provider: "mealdb",
    name: m.strMeal ?? "Recipe",
    thumb: m.strMealThumb ?? "",
    category: m.strCategory ?? "",
    area: m.strArea ?? "",
    url: m.strSource?.startsWith("http") ? m.strSource : mealdbUrl,
    mealdbUrl,
    sourceName: null,
    youtube: m.strYoutube?.startsWith("http") ? m.strYoutube : null,
    likes: 0,
    perServing: null,
    servings: null,
    ingredients,
    instructions: m.strInstructions ?? "",
    level,
  });
}

// ---------- cost estimate (rough, US grocery prices) ----------

const PRICE_RULES: { re: RegExp; usd: number }[] = [
  { re: /\b(beef|steak|lamb|pork|chicken|turkey|duck|salmon|tuna|cod|fish|prawn|shrimp|bacon|sausage|chorizo|ham|mince|veal|goat|haddock|mussel|crab|lobster|scallop)/i, usd: 6 },
  { re: /\b(cheese|parmesan|mozzarella|cream|yogurt|yoghurt|butter|milk|egg)/i, usd: 3 },
  { re: /\b(pasta|spaghetti|noodle|rice|bread|tortilla|potato|couscous|quinoa|oat|lentil|chickpea|bean|pastry)/i, usd: 2 },
  { re: /\b(powder|ground|seed|dried|paprika|cumin|cinnamon|oregano|thyme|bay|chilli flake|turmeric|nutmeg|clove|extract|stock|cube|vinegar|soy sauce|sauce|paste|mustard|honey|syrup)/i, usd: 1.5 },
];
export function priceOf(ingredient: string): number {
  return PRICE_RULES.find((r) => r.re.test(ingredient))?.usd ?? 1.75; // produce / misc default
}

// ---------- diet scoring ----------

const PROTEIN = /\b(chicken|beef|pork|lamb|salmon|tuna|cod|fish|prawn|shrimp|egg|turkey|tofu|lentil|chickpea|bean|greek yogurt|cottage cheese|mince|steak|duck|goat|quinoa|haddock|tempeh|edamame)/i;
const VEG = /\b(spinach|kale|broccoli|carrot|bell pepper|red pepper|green pepper|tomato|onion|garlic|mushroom|courgette|zucchini|aubergine|eggplant|cabbage|lettuce|pea|sweet potato|squash|pumpkin|cauliflower|celery|leek|asparagus|avocado|bean|lentil|chickpea|quinoa|brown rice|oat|berr|apple|lemon|lime|ginger|parsley|coriander|cilantro|basil|beetroot|chard|rocket|arugula|cucumber|fennel)/i;
const CARB = /\b(pasta|spaghetti|noodle|rice|bread|flour|potato|sugar|tortilla|couscous|pastry|dough|breadcrumb|honey|syrup|macaroni|lasagne|penne|fettuccine|tagliatelle|bun|bagel)/i;
const MEAT = /\b(chicken|beef|pork|lamb|bacon|sausage|ham|turkey|duck|mince|steak|chorizo|goat|veal|fish|salmon|tuna|cod|prawn|shrimp|anchov|gelatin|lard|haddock|mussel|crab|squid|oyster|kidney|liver|prosciutto|pancetta|salami)/i;
const RICH = /\b(double cream|heavy cream|butter|sugar|lard|deep[- ]?fr)/i;

export const DIET_CATEGORIES: Record<DietGoal, string[]> = {
  "high-protein": ["Chicken", "Beef", "Seafood", "Pork", "Lamb"],
  "nutrient-dense": ["Vegetarian", "Vegan", "Seafood", "Chicken"],
  "low-carb": ["Chicken", "Beef", "Seafood", "Pork", "Lamb", "Vegetarian"],
  vegetarian: ["Vegetarian", "Vegan"],
  balanced: ["Chicken", "Beef", "Seafood", "Vegetarian", "Pasta", "Pork"],
};

/** Higher = better fit for the goal. Returns -Infinity if it breaks a hard rule. */
export function dietScore(r: Recipe, goal: DietGoal): { score: number; note: string } {
  const names = r.ingredients.map((i) => i.name);
  const protein = names.filter((n) => PROTEIN.test(n)).length;
  const veg = names.filter((n) => VEG.test(n)).length;
  const carb = names.filter((n) => CARB.test(n)).length;
  const meat = names.some((n) => MEAT.test(n));
  const rich = names.filter((n) => RICH.test(n)).length;
  if (r.category === "Dessert") return { score: -Infinity, note: "" };

  switch (goal) {
    case "high-protein":
      return { score: protein * 2 + (["Chicken", "Beef", "Seafood", "Pork", "Lamb", "Goat"].includes(r.category) ? 2 : 0), note: `${protein} protein source${protein === 1 ? "" : "s"}` };
    case "nutrient-dense":
      return { score: veg * 1.5 + (protein > 0 ? 1 : 0) - rich, note: `${veg} veg & whole foods` };
    case "low-carb":
      return { score: protein + veg * 0.5 - carb * 3, note: carb === 0 ? "No starchy carbs" : `${carb} carb item${carb === 1 ? "" : "s"}` };
    case "vegetarian":
      return meat ? { score: -Infinity, note: "" } : { score: veg + protein, note: "Meat-free" };
    case "balanced":
      return { score: Math.min(protein, 2) + Math.min(veg, 4) * 0.7 - Math.max(0, carb - 2), note: `${protein} protein · ${veg} veg` };
  }
}

// ---------- matching recipes to your kitchen ----------

export function matchToKitchen(r: Recipe, items: UserItem[]): RecipeMatch {
  const have: string[] = [];
  const missing: string[] = [];
  const usesExpiring = new Set<string>();
  for (const ing of r.ingredients) {
    if (isStaple(ing.name)) continue;
    const owned = items.filter((it) => itemMatches(it.name, ing.name));
    if (owned.length) {
      have.push(ing.name);
      owned.filter((o) => o.urgent).forEach((o) => usesExpiring.add(o.name));
    } else {
      missing.push(ing.name);
    }
  }
  // Real price data (Spoonacular): whole-recipe cost × share of ingredients you're missing.
  // Otherwise fall back to rough per-ingredient estimates.
  const counted = have.length + missing.length;
  const toBuy =
    r.perServing && r.servings && counted
      ? Math.round(r.perServing * r.servings * (missing.length / counted) * 100) / 100
      : Math.round(missing.reduce((s, n) => s + priceOf(n), 0) * 100) / 100;
  return { ...r, have, missing, usesExpiring: [...usesExpiring], toBuy };
}

/** Small seeded PRNG so "Shuffle" gives repeatable variety. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function sample<T>(arr: T[], n: number, rand: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n);
}
