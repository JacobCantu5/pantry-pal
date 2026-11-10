// Receipt scanning: shared types, shelf-life guesses, non-food filter, and the on-device
// (Tesseract text) backup parser. Safe to import on client and server.
import type { Location } from "./pantry";

export type ReceiptLine = {
  raw: string;
  name: string;
  quantity: number;
  unit: string | null;
  price: number | null;
  food: boolean;
  category: string;
  location: Location;
  shelfDays: number;
};

export type ParsedReceipt = {
  store: string | null;
  date: string | null; // YYYY-MM-DD
  total: number | null;
  items: ReceiptLine[];
  /** Which AI model read it (for troubleshooting). */
  model?: string;
};

export type ScanSource = "gemini" | "device";

// ---------------------------------------------------------------- shelf life

type Guess = { location: Location; days: number; category: string };

/** Ordered: more specific phrases first ("peanut butter" before "butter"). */
const SHELF: [RegExp, Location, number, string][] = [
  [/\bfrozen|ice cream|popsicle|gelato|sorbet|waffles?\b|tater tots?/, "freezer", 120, "Frozen"],
  [/peanut butter|almond butter|nut butter/, "pantry", 180, "Pantry"],
  [/sweet potato|yam/, "pantry", 21, "Produce"],
  [/sour cream|cream cheese|cottage cheese/, "fridge", 14, "Dairy"],
  [/half (and|&) half|creamer|heavy cream|whipping cream/, "fridge", 10, "Dairy"],
  [/\bmilk\b/, "fridge", 7, "Dairy"],
  [/yogh?urt/, "fridge", 14, "Dairy"],
  [/shredded cheese/, "fridge", 21, "Dairy"],
  [/cheese|cheddar|mozzarella|parmesan/, "fridge", 28, "Dairy"],
  [/butter|margarine/, "fridge", 60, "Dairy"],
  [/\beggs?\b/, "fridge", 21, "Dairy"],
  [/hummus|tofu|guacamole|fresh salsa|pico/, "fridge", 7, "Fridge"],
  [/bacon/, "fridge", 7, "Meat"],
  [/hot dogs?|franks?\b/, "fridge", 14, "Meat"],
  [/deli|lunch ?meat|sliced turkey|\bham\b|salami|pepperoni/, "fridge", 5, "Meat"],
  [/sausage|bratwurst/, "fridge", 4, "Meat"],
  [/ground (beef|turkey|pork|chicken)|hamburger/, "fridge", 2, "Meat"],
  [/chicken|turkey|wings?\b|drumsticks?|thighs?\b/, "fridge", 2, "Meat"],
  [/beef|steak|roast|pork|chops?\b|lamb|ribs?\b/, "fridge", 3, "Meat"],
  [/salmon|tilapia|\bcod\b|shrimp|fish|tuna steak|crab|scallops?/, "fridge", 2, "Seafood"],
  [/lettuce|salad|spinach|arugula|greens|kale/, "fridge", 6, "Produce"],
  [/berr(y|ies)/, "fridge", 4, "Produce"],
  [/mushrooms?|zucchini|squash|asparagus|green beans/, "fridge", 5, "Produce"],
  [/broccoli|cauliflower|brussels/, "fridge", 6, "Produce"],
  [/cilantro|parsley|basil|herbs?\b|green onions?|scallions?/, "fridge", 7, "Produce"],
  [/\bcorn\b/, "fridge", 3, "Produce"],
  [/black pepper|peppercorn|pepper flakes/, "pantry", 365, "Pantry"],
  [/cucumbers?|bell peppers?|peppers?\b|jalape/, "fridge", 10, "Produce"],
  [/celery/, "fridge", 14, "Produce"],
  [/carrots?/, "fridge", 21, "Produce"],
  [/grapes?\b/, "fridge", 7, "Produce"],
  [/apples?\b/, "fridge", 30, "Produce"],
  [/lemons?|limes?|oranges?|clementines?|mandarins?|grapefruit/, "fridge", 21, "Produce"],
  [/avocados?/, "pantry", 4, "Produce"],
  [/bananas?/, "pantry", 5, "Produce"],
  [/tomato(es)?\b(?! sauce| paste)/, "pantry", 5, "Produce"],
  [/peach|pears?\b|plums?|nectarines?|mangos?|mangoes|pineapple|kiwi/, "pantry", 5, "Produce"],
  [/melon|watermelon|cantaloupe/, "pantry", 7, "Produce"],
  [/potato(es)?/, "pantry", 21, "Produce"],
  [/onions?|shallots?/, "pantry", 30, "Produce"],
  [/garlic/, "pantry", 60, "Produce"],
  [/tortillas?/, "pantry", 14, "Bakery"],
  [/bread|bagels?|buns?\b|rolls?\b|muffins?|croissants?|english muffin/, "pantry", 6, "Bakery"],
  [/orange juice|\boj\b|juice|lemonade/, "fridge", 10, "Drinks"],
  [/mayo|mayonnaise|salad dressing|dressing/, "fridge", 60, "Condiments"],
  [/salsa|pesto/, "fridge", 14, "Condiments"],
  [/ketchup|mustard|bbq sauce|hot sauce|soy sauce|syrup|honey|jam|jelly/, "pantry", 180, "Condiments"],
  [/pasta sauce|marinara|tomato sauce|tomato paste|canned|\bcan\b|soup|beans|broth|stock/, "pantry", 540, "Pantry"],
  [/rice|pasta|spaghetti|noodles|macaroni|flour|sugar|oats|oatmeal|lentils|quinoa/, "pantry", 365, "Grains"],
  [/cereal|granola|crackers|chips|pretzels|popcorn|cookies|snack/, "pantry", 60, "Snacks"],
  [/nuts\b|almonds|peanuts|cashews|trail mix|raisins/, "pantry", 180, "Snacks"],
  [/coffee|\btea\b/, "pantry", 180, "Drinks"],
  [/soda|cola|sparkling|seltzer|water|sports drink|energy drink|beer|wine/, "pantry", 270, "Drinks"],
  [/\boil\b|vinegar|spices?|salt|pepper\b|seasoning|baking/, "pantry", 365, "Pantry"],
];

export function guessShelfLife(name: string): Guess | null {
  const n = name.toLowerCase();
  for (const [re, location, days, category] of SHELF) if (re.test(n)) return { location, days, category };
  return null;
}

// ---------------------------------------------------------------- non-food

const NON_FOOD =
  /paper towel|toilet|tissue|napkin|trash bag|garbage|foil|plastic wrap|ziploc|storage bag|detergent|bleach|cleaner|soap|dish|sponge|shampoo|conditioner|toothpaste|toothbrush|deodorant|lotion|razor|diaper|wipes|batter(y|ies)|light ?bulb|pet food|dog food|cat food|litter|vitamin|medicine|ibuprofen|tylenol|bag fee|bottle deposit|\bcrv\b|gift card|magazine|candle|charcoal|propane/;

export const isNonFood = (s: string) => NON_FOOD.test(s.toLowerCase());

/** Lines that are never products: totals, tax, payment, savings, store chatter. */
const NOT_A_PRODUCT =
  /sub ?total|\btotal\b|\btax\b|balance|change due|\bchange\b|cash|visa|mastercard|amex|discover|debit|credit|\bcard\b|tender|approval|auth|ref ?#|savings|you saved|coupon|discount|promo|member|reward|points|loyalty|items? sold|thank you|receipt|cashier|register|store #|st#|tr#|\bterm\b|survey|www\.|\.com|phone|tel\b|return policy/;

// ---------------------------------------------------------------- backup text parser (on-device OCR)

const BRAND_PREFIX = /^(gv|great value|ks|kirkland( signature)?|mkt pntry|market pantry|good ?& ?gather|signature( select)?|kroger|heb|h-e-b|365|wf|o organics|simple truth|member'?s mark|tj'?s|trader joe'?s|publix|wegmans|aldi|friendly farms|happy farms)\s+/i;

const ABBREV: Record<string, string> = {
  whl: "whole", mlk: "milk", org: "organic", orgnc: "organic", bnls: "boneless", sknls: "skinless", chkn: "chicken", chk: "chicken",
  brst: "breast", grnd: "ground", gr: "ground", bf: "beef", brd: "bread", wht: "wheat", chs: "cheese", ched: "cheddar", shrd: "shredded",
  ygrt: "yogurt", yog: "yogurt", bnna: "bananas", ban: "bananas", appl: "apples", tom: "tomatoes", pot: "potatoes", lett: "lettuce",
  straw: "strawberries", strwbry: "strawberries", blueb: "blueberries", bluebry: "blueberries", rasp: "raspberries", grps: "grapes",
  oj: "orange juice", pb: "peanut butter", crm: "cream", sr: "sour", btr: "butter", lg: "large", xl: "extra large", eg: "eggs",
  grn: "green", onn: "onion", onio: "onion", pep: "peppers", veg: "vegetable", frz: "frozen", frzn: "frozen", ic: "ice cream",
  tort: "tortillas", spag: "spaghetti", sau: "sauce", crt: "carrots", brc: "broccoli", avoc: "avocados", cuc: "cucumber",
  spnch: "spinach", trky: "turkey", sliced: "sliced", sal: "salmon", shrmp: "shrimp", saus: "sausage", bcn: "bacon",
};

const titleCase = (s: string) => s.replace(/\b([a-z])/g, (m) => m.toUpperCase());

/** "GV WHL MLK 1GAL 0078742351" → "Whole Milk" */
export function cleanItemName(raw: string): string {
  let s = raw
    .toLowerCase()
    .replace(/\b\d{5,}\b/g, " ") // UPC / item codes
    .replace(/\b\d+(\.\d+)?\s?(oz|lb|lbs|ct|pk|gal|qt|pt|fl ?oz|l|ml|g|kg)\b/g, " ") // sizes
    .replace(/[^a-z&' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(BRAND_PREFIX, "");
  s = s
    .split(" ")
    .map((w) => ABBREV[w] ?? w)
    .filter((w) => w.length > 1 || w === "&")
    .join(" ");
  return titleCase(s).slice(0, 60);
}

function parseDate(text: string): string | null {
  const m = text.match(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})\b/);
  if (!m) return null;
  const [, mo, d, yRaw] = m;
  const y = yRaw.length === 2 ? `20${yRaw}` : yRaw;
  const iso = `${y}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}`;
  return Number.isNaN(Date.parse(iso)) ? null : iso;
}

export function completeLine(partial: Partial<ReceiptLine> & { raw: string; name: string }): ReceiptLine {
  const food = partial.food ?? !isNonFood(`${partial.name} ${partial.raw}`);
  const g = guessShelfLife(partial.name) ?? guessShelfLife(partial.raw);
  const days = Number(partial.shelfDays);
  return {
    raw: partial.raw,
    name: partial.name,
    quantity: partial.quantity && partial.quantity > 0 ? Math.min(99, partial.quantity) : 1,
    unit: partial.unit || null,
    price: typeof partial.price === "number" && Number.isFinite(partial.price) ? Math.round(partial.price * 100) / 100 : null,
    food,
    category: partial.category || g?.category || (food ? "Other" : "Household"),
    location: partial.location ?? g?.location ?? "pantry",
    shelfDays: Number.isFinite(days) && days > 0 ? Math.min(730, Math.round(days)) : (g?.days ?? 14),
  };
}

/** Best-effort parse of raw OCR text. Weaker than the AI reader, but works offline and free. */
export function parseReceiptText(text: string): ParsedReceipt {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const store = lines.find((l) => /[a-z]{3,}/i.test(l) && !NOT_A_PRODUCT.test(l.toLowerCase()))?.slice(0, 60) ?? null;
  let total: number | null = null;
  const items: ReceiptLine[] = [];
  let pendingQty = 1;

  for (const line of lines) {
    const lower = line.toLowerCase();
    // "2 @ 1.99" on its own line applies to the next/previous product line.
    const qtyOnly = lower.match(/^(\d+)\s*(?:@|at)\s*(?:1 for\s*)?\$?(\d+\.\d{2})\s*$/);
    if (qtyOnly) {
      // Belongs to whichever neighbouring line costs qty × unit price (stores print it before or after).
      const qty = Number(qtyOnly[1]);
      const lineTotal = qty * Number(qtyOnly[2]);
      const last = items[items.length - 1];
      if (last && last.quantity === 1 && last.price !== null && Math.abs(last.price - lineTotal) < 0.02) last.quantity = qty;
      else pendingQty = qty;
      continue;
    }
    const priced = line.match(/^(.*?[a-z].*?)\s+\$?(-?\d{1,4}[.,]\d{2})\s*-?[a-z*]{0,3}$/i);
    if (!priced) continue;
    const label = priced[1];
    const price = Number(priced[2].replace(",", "."));
    if (/\btotal\b/.test(lower) && !/sub ?total/.test(lower)) total = price;
    if (NOT_A_PRODUCT.test(lower) || price <= 0) continue;

    const qtyPrefix = label.match(/^(\d{1,2})\s*(x|@)?\s+(.*)$/i);
    const quantity = qtyPrefix ? Number(qtyPrefix[1]) : pendingQty;
    pendingQty = 1;
    const name = cleanItemName(qtyPrefix ? qtyPrefix[3] : label);
    if (name.length < 2) continue;
    items.push(completeLine({ raw: label, name, quantity, price }));
  }

  return { store, date: parseDate(text), total, items: mergeDuplicates(items) };
}

export function mergeDuplicates(items: ReceiptLine[]): ReceiptLine[] {
  const byName = new Map<string, ReceiptLine>();
  for (const it of items) {
    const key = it.name.toLowerCase();
    const prev = byName.get(key);
    if (!prev) byName.set(key, { ...it });
    else {
      prev.quantity += it.quantity;
      prev.price = prev.price !== null && it.price !== null ? Math.round((prev.price + it.price) * 100) / 100 : prev.price;
    }
  }
  return [...byName.values()];
}
