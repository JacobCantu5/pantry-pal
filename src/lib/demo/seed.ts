// The sample kitchen every demo starts with. Dates are relative, so it always looks current.
import type { ShelfDefault } from "@/lib/pantry";
import { takeId, type DemoState } from "./state";

function shift(todayISO: string, days: number): string {
  const d = new Date(`${todayISO}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** [name, category, quantity, unit, location, days until it expires] */
const ITEMS: [string, string, number, string | null, "fridge" | "freezer" | "pantry", number][] = [
  ["Spinach", "Produce", 1, "bag", "fridge", 0],
  ["Chicken breast", "Meat", 2, "lb", "fridge", 1],
  ["Strawberries", "Produce", 1, "lb", "fridge", 2],
  ["Bananas", "Produce", 4, null, "pantry", 3],
  ["Milk", "Dairy", 1, "gal", "fridge", 4],
  ["Bell peppers", "Produce", 3, null, "fridge", 6],
  ["Eggs", "Dairy", 12, null, "fridge", 16],
  ["Carrots", "Produce", 1, "bag", "fridge", 18],
  ["Onions", "Produce", 3, null, "pantry", 22],
  ["Cheddar cheese", "Dairy", 1, "block", "fridge", 25],
  ["Garlic", "Produce", 1, null, "pantry", 45],
  ["Ground beef", "Meat", 1, "lb", "freezer", 80],
  ["Frozen peas", "Frozen", 1, "bag", "freezer", 150],
  ["Pasta", "Grains", 2, "box", "pantry", 320],
  ["Rice", "Grains", 1, "bag", "pantry", 340],
  ["Black beans", "Pantry", 2, "can", "pantry", 480],
];

export function seedState(todayISO: string, now = new Date()): DemoState {
  const s: DemoState = { next: 1, items: [], shopping_items: [], saved_recipes: [], receipts: [] };
  const at = now.toISOString();
  for (const [name, category, quantity, unit, location, days] of ITEMS) {
    s.items.push({ id: takeId(s), name, category, quantity, unit, location, expires_on: shift(todayISO, days), status: "active", added_at: at });
  }
  for (const [name, quantity, checked] of [["Tomatoes", 4, false], ["Tortillas", 1, false], ["Olive oil", 1, false], ["Coffee", 1, true]] as const) {
    s.shopping_items.push({ id: takeId(s), user_id: "demo", name, quantity, unit: null, checked, created_at: at, checked_at: checked ? at : null });
  }
  for (const [store, days, total, item_count] of [["Corner Market", -5, 64.18, 17], ["Green Basket", -26, 82.47, 23]] as const) {
    s.receipts.push({ id: takeId(s), store, purchased_on: shift(todayISO, days), total, item_count, created_at: at });
  }
  s.saved_recipes.push({
    id: takeId(s),
    source: "custom",
    external_id: null,
    title: "Clear-out-the-fridge fried rice",
    image_url: null,
    source_url: null,
    area: null,
    category: null,
    minutes: 20,
    servings: 4,
    tier: "basic",
    ingredients: [
      { measure: "3 cups", name: "cooked rice" },
      { measure: "2", name: "eggs" },
      { measure: "1", name: "bell pepper" },
      { measure: "1 cup", name: "frozen peas" },
      { measure: "2 cloves", name: "garlic" },
      { measure: "2 tbsp", name: "soy sauce" },
    ],
    instructions:
      "Scramble the eggs and set them aside.\nFry the pepper, garlic and peas for 4 minutes.\nAdd the rice and soy sauce, and fry until hot.\nStir the eggs back in.",
    notes: "Works with any vegetables that need using up.",
    created_at: at,
    updated_at: at,
  });
  return s;
}

/** Same quick-add list as migration 0002_items.sql. */
export const DEMO_DEFAULTS: ShelfDefault[] = (
  [
    ["Milk", "milk", "Dairy", "fridge", 7],
    ["Eggs", "egg", "Dairy", "fridge", 21],
    ["Chicken", "drumstick", "Meat", "fridge", 2],
    ["Ground beef", "beef", "Meat", "fridge", 2],
    ["Salmon", "fish", "Seafood", "fridge", 2],
    ["Lettuce", "salad", "Produce", "fridge", 7],
    ["Carrots", "carrot", "Produce", "fridge", 21],
    ["Berries", "cherry", "Produce", "fridge", 4],
    ["Apples", "apple", "Produce", "fridge", 30],
    ["Bananas", "banana", "Produce", "pantry", 5],
    ["Lemons", "citrus", "Produce", "fridge", 21],
    ["Grapes", "grape", "Produce", "fridge", 7],
    ["Bread", "croissant", "Bakery", "pantry", 5],
    ["Leftovers", "soup", "Meals", "fridge", 4],
    ["Ice cream", "ice-cream", "Frozen", "freezer", 60],
    ["Rice", "wheat", "Grains", "pantry", 365],
  ] as [string, string, string, ShelfDefault["location"], number][]
).map(([name, icon, category, location, days], i) => ({ id: i + 1, name, icon, category, location, days }));

/** A made-up receipt for visitors who don't have one handy. Two lines match the sample shopping list. */
export function sampleReceiptText(today = new Date()): string {
  const date = `${String(today.getMonth() + 1).padStart(2, "0")}/${String(today.getDate()).padStart(2, "0")}/${today.getFullYear()}`;
  return [
    "CORNER MARKET",
    date,
    "TORTILLAS 10CT 2.79",
    "4 TOMATOES 3.16",
    "BNLS SKNLS CHKN BRST 8.47",
    "SHRD CHED CHS 8OZ 3.29",
    "AVOCADOS 4.50",
    "SR CRM 16OZ 2.19",
    "PAPER TOWELS 6.49",
    "SUBTOTAL 30.89",
    "TAX 0.54",
    "TOTAL 31.43",
    "THANK YOU",
  ].join("\n");
}
