// Server-only: reads receipt photos with Google's Gemini (free tier via Google AI Studio key).
// Throws GeminiUnavailable when there's no key, the free limit is used up, or Google is busy,
// so the app can fall back to the on-device reader.
import { completeLine, mergeDuplicates, type ParsedReceipt } from "./receipt";
import type { Location } from "./pantry";

export class GeminiUnavailable extends Error {}

export const geminiEnabled = () => Boolean(process.env.GEMINI_API_KEY);

const MODELS = [process.env.GEMINI_MODEL, "gemini-2.5-flash", "gemini-flash-latest"].filter(Boolean) as string[];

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

  const body = JSON.stringify({
    contents: [
      {
        role: "user",
        parts: [{ text: PROMPT }, ...images.map((i) => ({ inline_data: { mime_type: i.mime, data: i.data } }))],
      },
    ],
    generationConfig: { temperature: 0, responseMimeType: "application/json", responseSchema: SCHEMA },
  });

  let lastError = "";
  for (const model of [...new Set(MODELS)]) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body,
      signal: AbortSignal.timeout(45_000),
    }).catch((e: unknown) => {
      throw new GeminiUnavailable(`Gemini request failed: ${e instanceof Error ? e.message : e}`);
    });

    if (res.status === 404) {
      lastError = `model ${model} not found`;
      continue; // try the next model name
    }
    if (res.status === 429 || res.status === 503 || res.status === 500) {
      throw new GeminiUnavailable(`Gemini busy or free limit reached (${res.status})`);
    }
    if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 300)}`);

    const json = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    let parsed: { store?: string | null; date?: string | null; total?: number | null; items?: RawItem[] };
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error("Gemini returned unreadable output");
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
    };
  }
  throw new GeminiUnavailable(`No Gemini model available (${lastError})`);
}
