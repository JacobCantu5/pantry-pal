// Server-only: reads receipt photos with Google's Gemini (free tier via Google AI Studio key).
// Throws GeminiUnavailable when there's no key, the free limit is used up, or Google is busy,
// so the app can fall back to the on-device reader.
import { completeLine, mergeDuplicates, type ParsedReceipt } from "./receipt";
import type { Location } from "./pantry";

export class GeminiUnavailable extends Error {}

export const geminiEnabled = () => Boolean(process.env.GEMINI_API_KEY);

// Tried in order. Free-tier models are often briefly "busy" (503), so we move down the list instead of failing.
// Tested Nov 2026 on a sample receipt: 3.1 Flash-Lite was accurate in ~10s (and has the roomiest free limits);
// 3.5 Flash was equally accurate but ~20s; 2.5 Flash is the older stable fallback.
const models = () =>
  [...new Set([process.env.GEMINI_MODEL, "gemini-3.1-flash-lite", "gemini-3.5-flash", "gemini-2.5-flash"].filter(Boolean) as string[])];

/** Keep "thinking" light: receipts don't need deep reasoning, and it's much faster. */
function thinkingFor(model: string): Record<string, unknown> | undefined {
  if (model.startsWith("gemini-2.5")) return { thinkingBudget: 0 };
  if (/^gemini-3/.test(model)) return { thinkingLevel: "low" };
  return undefined;
}

const PER_MODEL_TIMEOUT_MS = 30_000;
const TOTAL_BUDGET_MS = 55_000;

const PROMPT = `You read photos of grocery store receipts for a home pantry app.
Return every purchased product line. For each one:
- raw: the line text as printed.
- name: the plain, everyday grocery name a person would write on a fridge list (e.g. "GV WHL MLK 1GAL" -> "Whole milk", "BNLS SKNLS CHKN BRST" -> "Chicken breast", "BANANAS 2.31 LB" -> "Bananas"). No brand names, sizes or codes.
- quantity: number of units bought (from "2 @ 1.99", "QTY 2", etc.), default 1. Items sold by weight count as 1.
- unit: package or weight unit if obvious ("gal", "lb", "oz", "dozen", "pack"), else null.
- price: the line's total price in dollars, or null.
- food: true for anything you eat or drink; false for household, cleaning, paper goods, personal care, pet, pharmacy, bags and deposits.
- category: one of Produce, Dairy, Meat, Seafood, Bakery, Frozen, Pantry, Grains, Snacks, Drinks, Condiments, Household, Other.
- location: where it is stored at home: "fridge", "freezer" or "pantry".
- shelfDays: typical days it stays good after purchase in that location, unopened (milk 7, chicken 2, bananas 5, rice 365, frozen pizza 120).
Lines like "2 @ 0.69" or "QTY 2" are quantity details for the product printed next to them, not products themselves.
Do NOT list subtotal, tax, total, payment, change, savings, coupon or discount lines. Merge repeated lines of the same product by adding quantities and prices.
Also return store (store name or null), date (purchase date as YYYY-MM-DD or null) and total (the receipt total in dollars or null).
If there are several photos, they are consecutive parts of one long receipt: don't double-count lines that appear in two overlapping photos.
If the image is not a receipt, return an empty items list.`;

const SCHEMA = {
  type: "OBJECT",
  properties: {
    store: { type: "STRING", nullable: true },
    date: { type: "STRING", nullable: true },
    total: { type: "NUMBER", nullable: true },
    items: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          raw: { type: "STRING" },
          name: { type: "STRING" },
          quantity: { type: "NUMBER" },
          unit: { type: "STRING", nullable: true },
          price: { type: "NUMBER", nullable: true },
          food: { type: "BOOLEAN" },
          category: { type: "STRING" },
          location: { type: "STRING", enum: ["fridge", "freezer", "pantry"] },
          shelfDays: { type: "INTEGER" },
        },
        required: ["raw", "name", "quantity", "food", "category", "location", "shelfDays"],
      },
    },
  },
  required: ["items"],
};

type RawItem = {
  raw?: string;
  name?: string;
  quantity?: number;
  unit?: string | null;
  price?: number | null;
  food?: boolean;
  category?: string;
  location?: string;
  shelfDays?: number;
};

/** images: base64 JPEG/PNG/WebP data (no "data:" prefix). */
export async function readReceiptWithGemini(images: { mime: string; data: string }[]): Promise<ParsedReceipt> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new GeminiUnavailable("No GEMINI_API_KEY set");

  const contents = [
    {
      role: "user",
      parts: [{ text: PROMPT }, ...images.map((i) => ({ inline_data: { mime_type: i.mime, data: i.data } }))],
    },
  ];
  const makeBody = (thinkingConfig?: Record<string, unknown>) =>
    JSON.stringify({
      contents,
      generationConfig: {
        temperature: 0,
        responseMimeType: "application/json",
        responseSchema: SCHEMA,
        ...(thinkingConfig ? { thinkingConfig } : {}),
      },
    });

  const started = Date.now();
  const failures: string[] = [];
  for (const model of models()) {
    const left = TOTAL_BUDGET_MS - (Date.now() - started);
    if (left < 8_000) break;
    const post = (body: string) =>
      fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body,
        signal: AbortSignal.timeout(Math.min(PER_MODEL_TIMEOUT_MS, left)),
      });

    let res: Response;
    try {
      const thinking = thinkingFor(model);
      res = await post(makeBody(thinking));
      // A model that doesn't accept our thinking setting: retry once without it.
      if (res.status === 400 && thinking) {
        const detail = await res.clone().text();
        if (/thinking/i.test(detail)) res = await post(makeBody());
      }
    } catch (e) {
      failures.push(`${model}: ${e instanceof Error && e.name === "TimeoutError" ? "timed out" : "network error"}`);
      continue;
    }

    // Busy / out of free quota / unknown model → try the next one.
    if ([404, 429, 500, 503].includes(res.status)) {
      failures.push(`${model}: ${res.status}`);
      continue;
    }
    if (!res.ok) {
      failures.push(`${model}: ${res.status} ${(await res.text()).slice(0, 160)}`);
      continue;
    }

    const json = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    let parsed: { store?: string | null; date?: string | null; total?: number | null; items?: RawItem[] };
    try {
      parsed = JSON.parse(text);
    } catch {
      failures.push(`${model}: unreadable output`);
      continue;
    }

    const items = (parsed.items ?? [])
      .filter((i) => i.name && i.name.trim().length > 1)
      .map((i) =>
        completeLine({
          raw: (i.raw ?? i.name ?? "").slice(0, 120),
          name: i.name!.trim().slice(0, 60),
          quantity: Number(i.quantity) || 1,
          unit: i.unit ?? null,
          price: typeof i.price === "number" ? i.price : null,
          food: i.food,
          category: i.category,
          location: (["fridge", "freezer", "pantry"].includes(i.location ?? "") ? i.location : undefined) as Location | undefined,
          shelfDays: i.shelfDays,
        }),
      );
    const date = parsed.date && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date) ? parsed.date : null;
    return {
      store: parsed.store?.slice(0, 60) || null,
      date,
      total: typeof parsed.total === "number" ? Math.round(parsed.total * 100) / 100 : null,
      items: mergeDuplicates(items),
      model,
    };
  }
  throw new GeminiUnavailable(`No Gemini model available (${failures.join("; ")})`);
}
