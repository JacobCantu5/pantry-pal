"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  addDaysISO,
  freshness,
  LOCATIONS,
  sortByExpiry,
  type Item,
  type Location,
  type ShelfDefault,
} from "@/lib/pantry";
import { ItemForm, type ItemDraft } from "./ItemForm";
import { ItemRow } from "./ItemRow";
import { QuickAdd } from "./QuickAdd";
import { Sheet } from "./Sheet";

type Tab = "all" | Location;
const COLUMNS = "id,name,category,quantity,unit,location,expires_on,status,added_at";

export function PantryView({
  initialItems,
  defaults,
}: {
  initialItems: Item[];
  defaults: ShelfDefault[];
}) {
  const supabase = useMemo(() => createClient(), []);
  const [items, setItems] = useState<Item[]>(initialItems);
  const [tab, setTab] = useState<Tab>("all");
  const [sheet, setSheet] = useState<{ mode: "add" } | { mode: "edit"; item: Item } | null>(null);
  const [justAdded, setJustAdded] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const visible = useMemo(
    () => items.filter((i) => tab === "all" || i.location === tab).sort(sortByExpiry),
    [items, tab],
  );
  const urgent = items.filter((i) => freshness(i.expires_on).rank === 0).length;

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  }

  async function insert(draft: ItemDraft): Promise<boolean> {
    const { data, error } = await supabase.from("items").insert(draft).select(COLUMNS).single();
    if (error) {
      flash(`Couldn't add: ${error.message}`);
      return false;
    }
    setItems((prev) => [...prev, data as Item]);
    return true;
  }

  async function quickAdd(d: ShelfDefault) {
    setJustAdded(d.id);
    setTimeout(() => setJustAdded((cur) => (cur === d.id ? null : cur)), 1200);
    const ok = await insert({
      name: d.name,
      category: d.category,
      quantity: 1,
      unit: null,
      location: d.location,
      expires_on: addDaysISO(d.days),
    });
    if (ok) flash(`${d.name} added`);
  }

  async function update(id: string, draft: ItemDraft) {
    const { data, error } = await supabase.from("items").update(draft).eq("id", id).select(COLUMNS).single();
    if (error) return flash(`Couldn't save: ${error.message}`);
    setItems((prev) => prev.map((i) => (i.id === id ? (data as Item) : i)));
    setSheet(null);
  }

  async function finish(item: Item, status: "used" | "tossed") {
    setItems((prev) => prev.filter((i) => i.id !== item.id)); // optimistic
    setSheet(null);
    const { error } = await supabase
      .from("items")
      .update({ status, finished_at: new Date().toISOString() })
      .eq("id", item.id);
    if (error) {
      setItems((prev) => [...prev, item]);
      return flash(`Couldn't update: ${error.message}`);
    }
    flash(status === "used" ? `Nice — ${item.name} used up` : `${item.name} tossed`);
  }

  async function remove(item: Item) {
    setItems((prev) => prev.filter((i) => i.id !== item.id));
    setSheet(null);
    const { error } = await supabase.from("items").delete().eq("id", item.id);
    if (error) {
      setItems((prev) => [...prev, item]);
      flash(`Couldn't delete: ${error.message}`);
    }
  }

  const tabs: { value: Tab; label: string }[] = [{ value: "all", label: "All" }, ...LOCATIONS];

  return (
    <div className="flex flex-col gap-8 pb-28">
      <QuickAdd defaults={defaults} onPick={quickAdd} justAdded={justAdded} />

      <section aria-labelledby="list-title" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="list-title" className="font-display text-3xl font-semibold">
            In your kitchen
          </h2>
          {urgent > 0 && (
            <span className="rounded-full bg-tomato/25 px-3 py-1 text-xs font-semibold">
              {urgent} to use today
            </span>
          )}
        </div>

        <div role="tablist" aria-label="Filter by location" className="flex gap-2 overflow-x-auto pb-1">
          {tabs.map((t) => {
            const count = t.value === "all" ? items.length : items.filter((i) => i.location === t.value).length;
            const active = tab === t.value;
            return (
              <button
                key={t.value}
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.value)}
                className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium transition ${
                  active ? "bg-ink text-cream" : "bg-card text-ink shadow-soft hover:-translate-y-0.5"
                }`}
              >
                {t.label}
                <span className={`rounded-full px-2 text-xs ${active ? "bg-cream/20" : "bg-ink/10"}`}>{count}</span>
              </button>
            );
          })}
        </div>

        {visible.length === 0 ? (
          <div className="rounded-blob bg-card p-8 text-center shadow-soft">
            <p className="font-display text-2xl font-semibold">Nothing here yet</p>
            <p className="mt-1 text-ink-soft">Tap a quick-add tile above, or add something with the + button.</p>
          </div>
        ) : (
          <>
            <ul className="flex flex-col gap-2.5">
              {visible.map((item) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  onOpen={() => setSheet({ mode: "edit", item })}
                  onFinish={(s) => finish(item, s)}
                />
              ))}
            </ul>
            <p className="text-center text-xs text-ink-soft">Tip: swipe an item left to mark it used or tossed.</p>
          </>
        )}
      </section>

      {/* Primary action — thumb-reachable */}
      <button
        type="button"
        onClick={() => setSheet({ mode: "add" })}
        className="fixed right-4 bottom-[calc(1.25rem+env(safe-area-inset-bottom))] z-10 inline-flex min-h-14 items-center gap-2 rounded-full bg-tomato px-6 font-semibold text-ink shadow-soft-lg transition duration-200 hover:-translate-y-0.5 sm:right-8"
      >
        <Plus className="size-5" aria-hidden />
        Add item
      </button>

      <Sheet
        open={sheet !== null}
        onClose={() => setSheet(null)}
        title={sheet?.mode === "edit" ? "Edit item" : "Add an item"}
      >
        {sheet?.mode === "add" && (
          <ItemForm
            onSave={async (d) => {
              if (await insert(d)) {
                setSheet(null);
                flash(`${d.name} added`);
              }
            }}
          />
        )}
        {sheet?.mode === "edit" && (
          <ItemForm
            key={sheet.item.id}
            initial={sheet.item}
            onSave={(d) => update(sheet.item.id, d)}
            onFinish={(s) => finish(sheet.item, s)}
            onDelete={() => remove(sheet.item)}
          />
        )}
      </Sheet>

      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-20 flex justify-center px-4">
        {toast && (
          <p className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-cream shadow-soft-lg">{toast}</p>
        )}
      </div>
    </div>
  );
}
