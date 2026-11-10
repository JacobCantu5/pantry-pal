"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { itemMatches } from "@/lib/recipes";
import type { Location } from "@/lib/pantry";
import type { ScanSource } from "@/lib/receipt";

export type ReviewedItem = {
  name: string;
  quantity: number;
  unit: string | null;
  category: string;
  location: Location;
  expires_on: string | null;
};

export type ReceiptSummary = {
  store: string | null;
  date: string | null;
  total: number | null;
  source: ScanSource;
  /** Every priced line on the receipt (food and not), for spending history. */
  lines: { name: string; price: number | null; quantity: number; food: boolean }[];
};

const LOCS = new Set(["fridge", "freezer", "pantry"]);
const ISO = /^\d{4}-\d{2}-\d{2}$/;

export async function addFromReceipt(items: ReviewedItem[], receipt: ReceiptSummary) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false as const, error: "Not signed in" };

  const rows = items
    .slice(0, 100)
    .map((i) => ({
      name: String(i.name ?? "").trim().slice(0, 80),
      quantity: Math.min(999, Math.max(0.01, Number(i.quantity) || 1)),
      unit: i.unit ? String(i.unit).slice(0, 20) : null,
      category: i.category ? String(i.category).slice(0, 40) : null,
      location: LOCS.has(i.location) ? i.location : "pantry",
      expires_on: i.expires_on && ISO.test(i.expires_on) ? i.expires_on : null,
    }))
    .filter((r) => r.name.length > 0);

  if (rows.length) {
    const { error } = await supabase.from("items").insert(rows);
    if (error) return { ok: false as const, error: "Couldn't add the items. Please try again." };
  }

  // Tick off matching shopping-list items.
  let ticked = 0;
  const { data: open } = await supabase.from("shopping_items").select("id,name").eq("checked", false);
  const toTick = (open ?? []).filter((s) => rows.some((r) => itemMatches(s.name, r.name) || itemMatches(r.name, s.name)));
  if (toTick.length) {
    const { error } = await supabase
      .from("shopping_items")
      .update({ checked: true, checked_at: new Date().toISOString() })
      .in(
        "id",
        toTick.map((t) => t.id),
      );
    if (!error) ticked = toTick.length;
  }

  // Spending history (best-effort; never blocks adding food).
  const lines = (receipt.lines ?? []).slice(0, 150).map((l) => ({
    name: String(l.name ?? "").slice(0, 80),
    price: typeof l.price === "number" && Number.isFinite(l.price) ? Math.round(l.price * 100) / 100 : null,
    quantity: Number(l.quantity) || 1,
    food: !!l.food,
  }));
  const summed = lines.reduce((s, l) => s + (l.price ?? 0), 0);
  const total = typeof receipt.total === "number" && receipt.total > 0 ? receipt.total : summed > 0 ? summed : null;
  await supabase.from("receipts").insert({
    store: receipt.store ? String(receipt.store).slice(0, 80) : null,
    ...(receipt.date && ISO.test(receipt.date) && receipt.date <= new Date().toISOString().slice(0, 10)
      ? { purchased_on: receipt.date }
      : {}),
    total: total !== null ? Math.round(total * 100) / 100 : null,
    item_count: lines.length,
    items: lines,
    source: receipt.source === "device" ? "device" : "gemini",
  });

  revalidatePath("/pantry");
  revalidatePath("/shopping");
  return { ok: true as const, added: rows.length, ticked };
}

/** Remove a receipt from spending history (doesn't touch kitchen items). */
export async function deleteReceipt(id: string): Promise<void> {
  const supabase = await createClient();
  await supabase.from("receipts").delete().eq("id", id);
  revalidatePath("/pantry/scan");
}
