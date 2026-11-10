// Budget grocery list of versatile staples (not a fixed meal plan).
// Runs entirely from this built-in catalog: instant, free, works offline, uses no recipe API points.
// Prices are rough US supermarket averages (late 2026) for the package size shown.
import { seeded, type DietGoal } from "./recipes";

export type Aisle = "Protein" | "Produce" | "Dairy & eggs" | "Grains & bread" | "Pantry" | "Frozen";
type Role = "protein" | "veg" | "fruit" | "carb" | "dairy" | "flavor";

export type Staple = {
  id: string;
  name: string;
  pack: string;
  price: number;
  aisle: Aisle;
  role: Role;
  uses: string[];
  /** Diet traits, 0-3. */
  protein: number;
  carb: number;
  fiber: number;
  meat?: boolean;
  /** Perishable packs scale with household size; shelf-stable ones don't. */
  scales?: boolean;
};

// How a kitchen item counts as "already have it": every word of a match phrase appears in the
// kitchen item's name, and none of the `not` words do ("Coconut milk" is not "Milk").
const MATCH: Record<string, { match: string[]; not?: string[] }> = {
  "chicken-thighs": { match: ["chicken thigh", "chicken"], not: ["broth", "stock", "nugget", "soup", "breast", "sausage"] },
  "chicken-breast": { match: ["chicken breast", "chicken"], not: ["broth", "stock", "nugget", "soup", "thigh", "sausage"] },
  "ground-beef": { match: ["ground beef", "hamburger", "beef mince", "minced beef"] },
  "ground-turkey": { match: ["ground turkey"] },
  sausage: { match: ["sausage", "kielbasa"], not: ["chicken"] },
  salmon: { match: ["salmon"] },
  tuna: { match: ["tuna"] },
  eggs: { match: ["egg"], not: ["noodle", "plant"] },
  "black-beans": { match: ["black bean"] },
  chickpeas: { match: ["chickpea", "garbanzo"] },
  lentils: { match: ["lentil"] },
  tofu: { match: ["tofu"] },
  "peanut-butter": { match: ["peanut butter"] },
  "greek-yogurt": { match: ["yogurt", "yoghurt"] },
  milk: { match: ["milk"], not: ["coconut", "almond", "oat", "soy", "chocolate"] },
  cheese: { match: ["cheese", "cheddar", "mozzarella"], not: ["cottage", "cream"] },
  "cottage-cheese": { match: ["cottage cheese"] },
  butter: { match: ["butter"], not: ["peanut", "almond", "nut", "milk"] },
  onions: { match: ["onion"], not: ["green", "powder"] },
  garlic: { match: ["garlic"], not: ["powder", "salt"] },
  potatoes: { match: ["potato"], not: ["sweet", "chip"] },
  "sweet-potatoes": { match: ["sweet potato", "yam"] },
  carrots: { match: ["carrot"] },
  broccoli: { match: ["broccoli"] },
  spinach: { match: ["spinach"] },
  romaine: { match: ["romaine", "lettuce", "salad mix"] },
  "bell-peppers": { match: ["bell pepper", "pepper"], not: ["black", "flake", "jalapeno", "chili"] },
  tomatoes: { match: ["tomato"], not: ["sauce", "paste", "canned", "diced", "crushed"] },
  zucchini: { match: ["zucchini"] },
  cabbage: { match: ["cabbage", "coleslaw"] },
  cauliflower: { match: ["cauliflower"] },
  cucumbers: { match: ["cucumber"] },
  avocados: { match: ["avocado"] },
  bananas: { match: ["banana"] },
  apples: { match: ["apple"], not: ["juice", "sauce", "vinegar"] },
  limes: { match: ["lime"] },
  rice: { match: ["rice"], not: ["cauliflower", "vinegar", "cake"] },
  pasta: { match: ["pasta", "spaghetti", "penne", "macaroni", "noodle"], not: ["sauce"] },
  tortillas: { match: ["tortilla"], not: ["chip"] },
  bread: { match: ["bread", "loaf"], not: ["crumb"] },
  oats: { match: ["oat", "oatmeal"], not: ["milk"] },
  quinoa: { match: ["quinoa"] },
  "canned-tomatoes": { match: ["diced tomato", "canned tomato", "crushed tomato"] },
  "pasta-sauce": { match: ["pasta sauce", "marinara", "spaghetti sauce"] },
  broth: { match: ["broth", "stock"] },
  salsa: { match: ["salsa"] },
  "soy-sauce": { match: ["soy sauce"] },
  "coconut-milk": { match: ["coconut milk"] },
  "frozen-veg": { match: ["mixed vegetable", "mixed veg", "frozen vegetable"] },
  "frozen-broccoli": { match: ["broccoli"] },
  "frozen-berries": { match: ["berry", "strawberry", "blueberry", "raspberry"] },
};

const words = (s: string) =>
  s
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(Boolean)
    .map((w) => (w.endsWith("oes") ? w.slice(0, -2) : w.endsWith("ies") ? `${w.slice(0, -3)}y` : w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w));

/** Does this kitchen item cover the staple? */
export function coversStaple(kitchenName: string, s: { id: string; name: string }): boolean {
  const k = new Set(words(kitchenName));
  const rule = MATCH[s.id] ?? { match: [s.name] };
  if (rule.not?.some((n) => words(n).every((w) => k.has(w)))) return false;
  return rule.match.some((phrase) => words(phrase).every((w) => k.has(w)));
}

const S = (s: Staple) => s;

export const STAPLES: Staple[] = [
  // Protein
  S({ id: "chicken-thighs", name: "Chicken thighs", pack: "3 lb pack", price: 7.5, aisle: "Protein", role: "protein", uses: ["tacos", "stir-fry", "sheet-pan dinners", "curry"], protein: 3, carb: 0, fiber: 0, meat: true, scales: true }),
  S({ id: "chicken-breast", name: "Chicken breast", pack: "2 lb pack", price: 8.5, aisle: "Protein", role: "protein", uses: ["salads", "wraps", "pasta", "rice bowls"], protein: 3, carb: 0, fiber: 0, meat: true, scales: true }),
  S({ id: "ground-beef", name: "Ground beef", pack: "1 lb", price: 6, aisle: "Protein", role: "protein", uses: ["tacos", "spaghetti", "chili", "burgers"], protein: 3, carb: 0, fiber: 0, meat: true, scales: true }),
  S({ id: "ground-turkey", name: "Ground turkey", pack: "1 lb", price: 5, aisle: "Protein", role: "protein", uses: ["tacos", "meatballs", "lettuce wraps", "chili"], protein: 3, carb: 0, fiber: 0, meat: true, scales: true }),
  S({ id: "sausage", name: "Smoked sausage", pack: "14 oz", price: 4, aisle: "Protein", role: "protein", uses: ["skillet dinners", "pasta", "breakfast", "soup"], protein: 2, carb: 0, fiber: 0, meat: true, scales: true }),
  S({ id: "salmon", name: "Frozen salmon fillets", pack: "1 lb bag", price: 9, aisle: "Frozen", role: "protein", uses: ["sheet-pan dinners", "rice bowls", "fish tacos"], protein: 3, carb: 0, fiber: 0, meat: true, scales: true }),
  S({ id: "tuna", name: "Canned tuna", pack: "3 cans", price: 4, aisle: "Pantry", role: "protein", uses: ["sandwiches", "pasta", "salads", "melts"], protein: 3, carb: 0, fiber: 0, meat: true }),
  S({ id: "eggs", name: "Eggs", pack: "18 count", price: 4.5, aisle: "Dairy & eggs", role: "protein", uses: ["breakfast", "fried rice", "omelets", "baking"], protein: 3, carb: 0, fiber: 0, scales: true }),
  S({ id: "black-beans", name: "Black beans", pack: "2 cans", price: 2, aisle: "Pantry", role: "protein", uses: ["burritos", "tacos", "bowls", "soup"], protein: 2, carb: 2, fiber: 3 }),
  S({ id: "chickpeas", name: "Chickpeas", pack: "2 cans", price: 2.2, aisle: "Pantry", role: "protein", uses: ["curry", "salads", "roasted snacks", "hummus"], protein: 2, carb: 2, fiber: 3 }),
  S({ id: "lentils", name: "Dry lentils", pack: "1 lb bag", price: 1.8, aisle: "Pantry", role: "protein", uses: ["soup", "curry", "sloppy joes", "chili"], protein: 3, carb: 2, fiber: 3 }),
  S({ id: "tofu", name: "Firm tofu", pack: "14 oz", price: 2.5, aisle: "Produce", role: "protein", uses: ["stir-fry", "scrambles", "rice bowls"], protein: 3, carb: 0, fiber: 1, scales: true }),
  S({ id: "peanut-butter", name: "Peanut butter", pack: "16 oz jar", price: 3.5, aisle: "Pantry", role: "protein", uses: ["toast", "smoothies", "noodle sauce", "snacks"], protein: 2, carb: 1, fiber: 1 }),

  // Dairy
  S({ id: "greek-yogurt", name: "Plain Greek yogurt", pack: "32 oz tub", price: 5, aisle: "Dairy & eggs", role: "dairy", uses: ["breakfast", "sauces", "marinades", "dips"], protein: 3, carb: 1, fiber: 0, scales: true }),
  S({ id: "milk", name: "Milk", pack: "1 gallon", price: 4, aisle: "Dairy & eggs", role: "dairy", uses: ["cereal & oats", "smoothies", "sauces", "baking"], protein: 1, carb: 1, fiber: 0, scales: true }),
  S({ id: "cheese", name: "Shredded cheese", pack: "16 oz bag", price: 5, aisle: "Dairy & eggs", role: "dairy", uses: ["tacos", "quesadillas", "pasta", "omelets"], protein: 2, carb: 0, fiber: 0, scales: true }),
  S({ id: "cottage-cheese", name: "Cottage cheese", pack: "16 oz", price: 3.5, aisle: "Dairy & eggs", role: "dairy", uses: ["breakfast", "snacks", "baked pasta"], protein: 3, carb: 1, fiber: 0 }),
  S({ id: "butter", name: "Butter", pack: "1 lb", price: 5, aisle: "Dairy & eggs", role: "flavor", uses: ["cooking", "toast", "baking"], protein: 0, carb: 0, fiber: 0 }),

  // Produce
  S({ id: "onions", name: "Yellow onions", pack: "3 lb bag", price: 3.5, aisle: "Produce", role: "flavor", uses: ["almost everything", "soups", "stir-fry", "tacos"], protein: 0, carb: 1, fiber: 1 }),
  S({ id: "garlic", name: "Garlic", pack: "3 bulbs", price: 1.5, aisle: "Produce", role: "flavor", uses: ["pasta", "stir-fry", "roasting", "sauces"], protein: 0, carb: 0, fiber: 0 }),
  S({ id: "potatoes", name: "Potatoes", pack: "5 lb bag", price: 5, aisle: "Produce", role: "carb", uses: ["roasting", "mash", "breakfast hash", "soup"], protein: 0, carb: 3, fiber: 1 }),
  S({ id: "sweet-potatoes", name: "Sweet potatoes", pack: "3 lb", price: 4, aisle: "Produce", role: "carb", uses: ["roasting", "bowls", "loaded baked potatoes"], protein: 0, carb: 2, fiber: 2 }),
  S({ id: "carrots", name: "Carrots", pack: "2 lb bag", price: 2, aisle: "Produce", role: "veg", uses: ["snacks", "soup", "stir-fry", "roasting"], protein: 0, carb: 1, fiber: 2 }),
  S({ id: "broccoli", name: "Broccoli", pack: "2 crowns", price: 3, aisle: "Produce", role: "veg", uses: ["stir-fry", "roasting", "pasta", "sides"], protein: 1, carb: 0, fiber: 3, scales: true }),
  S({ id: "spinach", name: "Baby spinach", pack: "10 oz", price: 3, aisle: "Produce", role: "veg", uses: ["salads", "omelets", "pasta", "smoothies"], protein: 1, carb: 0, fiber: 3, scales: true }),
  S({ id: "romaine", name: "Romaine lettuce", pack: "3 hearts", price: 3.5, aisle: "Produce", role: "veg", uses: ["salads", "wraps", "lettuce tacos"], protein: 0, carb: 0, fiber: 2, scales: true }),
  S({ id: "bell-peppers", name: "Bell peppers", pack: "3 pack", price: 4, aisle: "Produce", role: "veg", uses: ["fajitas", "stir-fry", "omelets", "snacks"], protein: 0, carb: 1, fiber: 2 }),
  S({ id: "tomatoes", name: "Tomatoes", pack: "1.5 lb", price: 3, aisle: "Produce", role: "veg", uses: ["tacos", "salads", "sandwiches", "sauces"], protein: 0, carb: 1, fiber: 1 }),
  S({ id: "zucchini", name: "Zucchini", pack: "2 medium", price: 2.5, aisle: "Produce", role: "veg", uses: ["roasting", "pasta", "skillet dinners"], protein: 0, carb: 0, fiber: 2 }),
  S({ id: "cabbage", name: "Green cabbage", pack: "1 head", price: 2.5, aisle: "Produce", role: "veg", uses: ["slaw", "tacos", "stir-fry", "soup"], protein: 0, carb: 1, fiber: 3 }),
  S({ id: "cauliflower", name: "Cauliflower", pack: "1 head", price: 3.5, aisle: "Produce", role: "veg", uses: ["roasting", "cauliflower rice", "curry"], protein: 1, carb: 0, fiber: 3 }),
  S({ id: "cucumbers", name: "Cucumbers", pack: "2", price: 1.6, aisle: "Produce", role: "veg", uses: ["salads", "bowls", "snacks"], protein: 0, carb: 0, fiber: 1 }),
  S({ id: "avocados", name: "Avocados", pack: "4 pack", price: 4, aisle: "Produce", role: "veg", uses: ["toast", "tacos", "bowls", "salads"], protein: 1, carb: 0, fiber: 3 }),
  S({ id: "bananas", name: "Bananas", pack: "1 bunch", price: 1.6, aisle: "Produce", role: "fruit", uses: ["breakfast", "smoothies", "snacks", "baking"], protein: 0, carb: 3, fiber: 2, scales: true }),
  S({ id: "apples", name: "Apples", pack: "3 lb bag", price: 5, aisle: "Produce", role: "fruit", uses: ["snacks", "oatmeal", "lunches"], protein: 0, carb: 2, fiber: 2 }),
  S({ id: "limes", name: "Limes", pack: "4", price: 1.5, aisle: "Produce", role: "flavor", uses: ["tacos", "bowls", "drinks"], protein: 0, carb: 0, fiber: 0 }),

  // Grains & bread
  S({ id: "rice", name: "Rice", pack: "2 lb bag", price: 3, aisle: "Grains & bread", role: "carb", uses: ["stir-fry", "fried rice", "burrito bowls", "curry"], protein: 1, carb: 3, fiber: 0 }),
  S({ id: "pasta", name: "Pasta", pack: "2 boxes", price: 3, aisle: "Grains & bread", role: "carb", uses: ["spaghetti", "pasta bakes", "pasta salad"], protein: 1, carb: 3, fiber: 1 }),
  S({ id: "tortillas", name: "Flour tortillas", pack: "10 count", price: 3, aisle: "Grains & bread", role: "carb", uses: ["tacos", "burritos", "quesadillas", "wraps"], protein: 1, carb: 3, fiber: 0 }),
  S({ id: "bread", name: "Whole wheat bread", pack: "1 loaf", price: 3.5, aisle: "Grains & bread", role: "carb", uses: ["sandwiches", "toast", "grilled cheese"], protein: 1, carb: 3, fiber: 2 }),
  S({ id: "oats", name: "Rolled oats", pack: "42 oz", price: 5, aisle: "Grains & bread", role: "carb", uses: ["oatmeal", "overnight oats", "baking"], protein: 1, carb: 3, fiber: 3 }),
  S({ id: "quinoa", name: "Quinoa", pack: "1 lb", price: 5, aisle: "Grains & bread", role: "carb", uses: ["bowls", "salads", "side dishes"], protein: 2, carb: 2, fiber: 2 }),

  // Pantry
  S({ id: "canned-tomatoes", name: "Diced tomatoes", pack: "2 cans", price: 2.4, aisle: "Pantry", role: "flavor", uses: ["chili", "soup", "curry", "pasta sauce"], protein: 0, carb: 1, fiber: 1 }),
  S({ id: "pasta-sauce", name: "Pasta sauce", pack: "24 oz jar", price: 3, aisle: "Pantry", role: "flavor", uses: ["spaghetti", "pizza toast", "meatballs"], protein: 0, carb: 1, fiber: 1 }),
  S({ id: "broth", name: "Chicken broth", pack: "32 oz", price: 2.5, aisle: "Pantry", role: "flavor", uses: ["soup", "rice", "sauces"], protein: 0, carb: 0, fiber: 0 }),
  S({ id: "salsa", name: "Salsa", pack: "16 oz jar", price: 3.5, aisle: "Pantry", role: "flavor", uses: ["tacos", "eggs", "bowls", "dip"], protein: 0, carb: 0, fiber: 0 }),
  S({ id: "soy-sauce", name: "Soy sauce", pack: "15 oz", price: 3, aisle: "Pantry", role: "flavor", uses: ["stir-fry", "fried rice", "marinades"], protein: 0, carb: 0, fiber: 0 }),
  S({ id: "coconut-milk", name: "Coconut milk", pack: "1 can", price: 2.5, aisle: "Pantry", role: "flavor", uses: ["curry", "soup", "smoothies"], protein: 0, carb: 0, fiber: 0 }),

  // Frozen
  S({ id: "frozen-veg", name: "Frozen mixed vegetables", pack: "2 lb bag", price: 3, aisle: "Frozen", role: "veg", uses: ["fried rice", "soup", "stir-fry", "pot pie"], protein: 1, carb: 1, fiber: 2 }),
  S({ id: "frozen-broccoli", name: "Frozen broccoli", pack: "2 lb bag", price: 3, aisle: "Frozen", role: "veg", uses: ["sides", "pasta", "stir-fry"], protein: 1, carb: 0, fiber: 3 }),
  S({ id: "frozen-berries", name: "Frozen berries", pack: "2 lb bag", price: 6, aisle: "Frozen", role: "fruit", uses: ["smoothies", "oatmeal", "yogurt bowls"], protein: 0, carb: 2, fiber: 3 }),
];

/**
 * Familiar meals the staples combine into. Each `needs` entry = "any one of these".
 * `family` keeps the list varied (only one kind of tacos, one fried rice…).
 */
type Idea = { name: string; needs: string[][]; lowCarb?: boolean; breakfast?: boolean; family?: string };

const IDEAS: Idea[] = [
  { name: "Chicken fried rice", family: "fried rice", needs: [["chicken-thighs", "chicken-breast"], ["rice"], ["frozen-veg", "carrots", "broccoli"], ["eggs"]] },
  { name: "Egg fried rice", family: "fried rice", needs: [["eggs"], ["rice"], ["frozen-veg", "carrots", "cabbage"]] },
  { name: "Cauliflower fried rice", family: "fried rice", needs: [["cauliflower"], ["eggs", "chicken-thighs", "tofu"], ["frozen-veg", "carrots"], ["soy-sauce"]], lowCarb: true },
  { name: "Tacos", family: "tacos", needs: [["ground-beef", "ground-turkey", "chicken-thighs", "black-beans"], ["tortillas"], ["salsa", "tomatoes", "avocados", "cabbage"]] },
  { name: "Lettuce-wrap tacos", family: "tacos", needs: [["ground-turkey", "ground-beef", "chicken-thighs"], ["romaine", "cabbage"], ["salsa", "tomatoes", "avocados"]], lowCarb: true },
  { name: "Bean & cheese burritos", family: "burritos", needs: [["black-beans"], ["tortillas"], ["cheese"]] },
  { name: "Quesadillas", family: "burritos", needs: [["tortillas"], ["cheese"], ["chicken-thighs", "chicken-breast", "black-beans", "bell-peppers"]] },
  { name: "Sheet-pan dinner", needs: [["chicken-thighs", "chicken-breast", "sausage", "salmon"], ["potatoes", "sweet-potatoes", "broccoli", "carrots", "bell-peppers", "zucchini", "cauliflower"]], lowCarb: true },
  { name: "Spaghetti with meat sauce", family: "pasta", needs: [["pasta"], ["pasta-sauce", "canned-tomatoes"], ["ground-beef", "ground-turkey", "sausage"]] },
  { name: "Lentil bolognese", family: "pasta", needs: [["pasta"], ["pasta-sauce", "canned-tomatoes"], ["lentils"]] },
  { name: "Pasta with vegetables", family: "pasta", needs: [["pasta"], ["zucchini", "broccoli", "spinach", "tomatoes", "bell-peppers", "frozen-broccoli"], ["cheese", "garlic", "butter"]] },
  { name: "Stir-fry with rice", needs: [["chicken-thighs", "chicken-breast", "tofu", "ground-beef"], ["broccoli", "bell-peppers", "frozen-veg", "cabbage", "carrots"], ["rice", "quinoa"], ["soy-sauce"]] },
  { name: "Chili", needs: [["ground-beef", "ground-turkey", "lentils", "black-beans"], ["canned-tomatoes"], ["black-beans", "chickpeas"], ["onions"]], lowCarb: true },
  { name: "Chickpea curry", needs: [["chickpeas"], ["coconut-milk", "canned-tomatoes"], ["rice", "quinoa", "cauliflower"], ["onions", "garlic"]] },
  { name: "Lentil soup", family: "soup", needs: [["lentils"], ["carrots"], ["canned-tomatoes", "broth"], ["onions"]] },
  { name: "Chicken & vegetable soup", family: "soup", needs: [["chicken-thighs", "chicken-breast"], ["broth"], ["carrots", "frozen-veg", "potatoes"]], lowCarb: true },
  { name: "Salmon rice bowls", needs: [["salmon"], ["rice", "quinoa"], ["avocados", "cucumbers", "spinach", "cabbage"]] },
  { name: "Tuna melts", needs: [["tuna"], ["bread"], ["cheese"]] },
  { name: "Chicken salad wraps", family: "salad", needs: [["chicken-breast", "chicken-thighs"], ["romaine", "spinach"], ["tortillas", "bread"]] },
  { name: "Big protein salad", family: "salad", needs: [["chicken-breast", "chicken-thighs", "tuna", "eggs", "chickpeas"], ["romaine", "spinach"], ["tomatoes", "cucumbers", "avocados", "bell-peppers"]], lowCarb: true },
  { name: "Loaded sweet potatoes", needs: [["sweet-potatoes"], ["black-beans", "chickpeas", "ground-turkey"], ["cheese", "salsa", "greek-yogurt"]] },
  { name: "Sausage & veggie skillet", needs: [["sausage"], ["potatoes", "bell-peppers", "zucchini", "cabbage"], ["onions"]], lowCarb: true },
  { name: "Veggie omelets", family: "eggs", breakfast: true, needs: [["eggs"], ["spinach", "bell-peppers", "tomatoes", "broccoli", "zucchini"]], lowCarb: true },
  { name: "Breakfast hash", family: "eggs", breakfast: true, needs: [["potatoes", "sweet-potatoes"], ["eggs", "sausage"], ["onions", "bell-peppers"]] },
  { name: "Tofu scramble", family: "eggs", breakfast: true, needs: [["tofu"], ["spinach", "bell-peppers", "tomatoes"]], lowCarb: true },
  { name: "Overnight oats", family: "oats", breakfast: true, needs: [["oats"], ["milk", "greek-yogurt"], ["bananas", "frozen-berries", "apples"]] },
  { name: "Yogurt & berry bowls", family: "oats", breakfast: true, needs: [["greek-yogurt"], ["frozen-berries", "bananas", "apples"]], lowCarb: true },
  { name: "Peanut butter banana toast", family: "toast", breakfast: true, needs: [["peanut-butter"], ["bread"], ["bananas"]] },
];

const DINNERS_TARGET = 6;
const BREAKFASTS_TARGET = 2;

export type ListItem = Staple & { packs: number; cost: number; inIdeas: number };
export type MealIdea = { name: string; uses: string[]; fromKitchen: string[]; link: string };
export type GroceryPlan = {
  items: ListItem[];
  total: number;
  budget: number;
  have: string[];
  ideas: MealIdea[];
};

export type GroceryPrefs = { goal: DietGoal; budget: number; people: number; seed: number };

function allowed(s: Staple, goal: DietGoal): boolean {
  if (goal === "vegetarian" && s.meat) return false;
  if (goal === "low-carb" && s.carb >= 3) return false;
  return true;
}

function score(s: Staple, goal: DietGoal, rand: () => number): number {
  let v = s.uses.length * 0.8 + rand() * 2.2 - s.price * 0.12;
  if (goal === "high-protein") v += s.protein * 1.4 - (s.carb >= 3 ? 1 : 0);
  if (goal === "nutrient-dense") v += s.fiber * 1.3 + (s.role === "veg" ? 1 : 0);
  if (goal === "low-carb") v += s.protein * 0.6 - s.carb * 0.8;
  if (goal === "vegetarian") v += s.protein * 0.6;
  // Mixed diets: a little nudge so the week includes some meat or fish, not only beans.
  if (goal !== "vegetarian" && s.meat) v += 1.5;
  return v;
}

/** The kitchen item that covers this staple, if any. */
function inKitchen(s: Staple, kitchen: string[]): string | null {
  return kitchen.find((k) => coversStaple(k, s)) ?? null;
}

/**
 * Meal-led shopping: pick a varied set of familiar meals that fit the diet, buy what they need
 * (reusing items across meals and using what you already have), then top up with basics.
 * The result is a list of versatile groceries; the meals are just ideas.
 */
export function buildGroceryPlan(prefs: GroceryPrefs, kitchenNames: string[]): GroceryPlan {
  const { goal, budget, people, seed } = prefs;
  const rand = seeded(seed);
  const byId = new Map(STAPLES.map((s) => [s.id, s]));
  const packsFor = (s: Staple) => (s.scales ? Math.max(1, Math.round(people / 2)) : 1);
  const priceOf = (s: Staple) => s.price * packsFor(s);
  const value = new Map(STAPLES.map((s) => [s.id, score(s, goal, rand)]));
  const priceWeight = Math.min(1.2, 30 / Math.max(20, budget));

  // What's already in the kitchen.
  const have = new Map<string, string>(); // staple id -> kitchen item name
  for (const s of STAPLES) {
    const k = inKitchen(s, kitchenNames);
    if (k) have.set(s.id, k);
  }

  const picked = new Map<string, ListItem>();
  let spent = 0;
  const owned = (id: string) => have.has(id) || picked.has(id);
  const buy = (s: Staple) => {
    const packs = packsFor(s);
    picked.set(s.id, { ...s, packs, cost: Math.round(s.price * packs * 100) / 100, inIdeas: 0 });
    spent += s.price * packs;
  };

  // Ideas that work for this diet (options trimmed to allowed items).
  const usable = IDEAS.map((i) => ({ ...i, needs: i.needs.map((g) => g.filter((id) => allowed(byId.get(id)!, goal))) })).filter(
    (i) => i.needs.every((g) => g.length > 0) && (goal !== "low-carb" || i.lowCarb),
  );
  const weight = (i: Idea) =>
    rand() * 3 + i.needs.reduce((sum, g) => sum + Math.max(...g.map((id) => value.get(id) ?? 0)), 0) / i.needs.length / 2;
  const ordered = usable.map((i) => ({ i, w: weight(i) })).sort((a, b) => b.w - a.w).map((x) => x.i);

  /** Cheapest way to complete an idea from here: items to buy + ids used. */
  const plan = (idea: Idea) => {
    const add: Staple[] = [];
    const used: string[] = [];
    for (const g of idea.needs) {
      const got = g.find(owned) ?? g.find((id) => add.some((a) => a.id === id));
      if (got) {
        used.push(got);
        continue;
      }
      // Tight budgets favour the cheapest option; bigger budgets favour the best fit for the diet.
      const pick = (s: Staple) => (value.get(s.id) ?? 0) - priceOf(s) * priceWeight;
      const best = g.map((id) => byId.get(id)!).sort((a, b) => pick(b) - pick(a))[0];
      add.push(best);
      used.push(best.id);
    }
    return { add, used, cost: add.reduce((s, a) => s + priceOf(a), 0) };
  };

  const chosen: { idea: Idea; used: string[] }[] = [];
  const families = new Set<string>();
  let dinners = 0;
  let breakfasts = 0;
  for (const idea of ordered) {
    const fam = idea.family ?? idea.name;
    if (families.has(fam)) continue;
    if (idea.breakfast ? breakfasts >= BREAKFASTS_TARGET : dinners >= DINNERS_TARGET) continue;
    const p = plan(idea);
    if (spent + p.cost > budget) continue;
    p.add.forEach(buy);
    chosen.push({ idea, used: p.used });
    families.add(fam);
    if (idea.breakfast) breakfasts++;
    else dinners++;
  }

  // Top up: cooking basics, then a fruit for snacks, if there's room.
  for (const id of ["onions", "garlic"]) {
    const s = byId.get(id)!;
    if (!owned(id) && spent + priceOf(s) <= budget) buy(s);
  }
  if (![...picked.values(), ...[...have.keys()].map((id) => byId.get(id)!)].some((s) => s.role === "fruit")) {
    const fruit = STAPLES.filter((s) => s.role === "fruit" && allowed(s, goal) && spent + priceOf(s) <= budget).sort(
      (a, b) => priceOf(a) - priceOf(b),
    )[0];
    if (fruit) buy(fruit);
  }

  // Ideas to show: the planned meals first, then anything else the list now makes.
  const name = (id: string) => byId.get(id)!.name;
  const toIdea = (idea: Idea, used: string[]): MealIdea => ({
    name: idea.name,
    uses: [...new Set(used.filter((id) => picked.has(id)).map(name))],
    fromKitchen: [...new Set(used.filter((id) => !picked.has(id) && have.has(id)).map((id) => have.get(id)!))],
    link: `https://www.allrecipes.com/search?q=${encodeURIComponent(idea.name)}`,
  });
  const ideas = chosen.map((c) => toIdea(c.idea, c.used));
  for (const idea of ordered) {
    if (ideas.length >= 10) break;
    if (families.has(idea.family ?? idea.name)) continue;
    const p = plan(idea);
    if (p.add.length === 0 && p.used.some((id) => picked.has(id))) {
      ideas.push(toIdea(idea, p.used));
      families.add(idea.family ?? idea.name);
    }
  }

  const items = [...picked.values()];
  for (const it of items) it.inIdeas = ideas.filter((i) => i.uses.includes(it.name)).length;

  // Leftover money: an extra pack of the perishables you'll use most (proteins and veg first).
  const extra = items
    .filter((it) => it.scales && it.inIdeas >= 1)
    .sort((a, b) => b.inIdeas - a.inIdeas || (b.role === "protein" ? 1 : 0) - (a.role === "protein" ? 1 : 0));
  for (const it of extra) {
    if (spent + it.price > budget) continue;
    it.packs += 1;
    it.cost = Math.round(it.price * it.packs * 100) / 100;
    spent += it.price;
  }

  return {
    items,
    total: Math.round(spent * 100) / 100,
    budget,
    have: [...new Set(have.values())],
    ideas,
  };
}

export const AISLE_ORDER: Aisle[] = ["Produce", "Protein", "Dairy & eggs", "Grains & bread", "Pantry", "Frozen"];
