"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, ScanLine } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  addDaysISO,
  bucketOf,
  BUCKETS,
  LOCATIONS,
  type Bucket,
  sortByExpiry,
  type Item,
  type Location,
  type ShelfDefault,
} from "@/lib/pantry";
import { useServerList } from "@/lib/use-server-list";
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
  const [items, setItems] = useServerList<Item>(initialItems);
  const [tab, setTab] = useState<Tab>("all");
  const [sheet, setSheet] = useState<{ mode: "add" } | { mode: "edit"; item: Item } | null>(null);
  const [justAdded, setJustAdded] = useState<number | null>(null);
  const [toast, setToast] = useState<{ msg: string; action?: { label: string; run: () => void } } | null>(null);

  const visible = useMemo(
    () => items.filter((i) => tab === "all" || i.location === tab).sort(sortByExpiry),
    [items, tab],
  );
  const counts = useMemo(() => {
    const c: Record<Bucket, number> = { today: 0, week: 0, good: 0 };
    items.forEach((i) => c[bucketOf(i.expires_on)]++);
    return c;
  }, [items]);

  function flash(msg: string, action?: { label: string; run: () => void }) {
    const t = { msg, action };
    setToast(t);
    setTimeout(() => setToast((cur) => (cur === t ? null : cur)), action ? 6000 : 2500);
  }

  async function addToShopping(item: Item) {
    setToast(null);
    const { error } = await supabase
      .from("shopping_items")
      .insert({ name: item.name, quantity: item.quantity, unit: item.unit });
    flash(error ? `Couldn't add to list: ${error.message}` : `${item.name} added to your shopping list`);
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
    flash(status === "used" ? `${item.name} used up` : `${item.name} tossed`, {
      label: "Add to list",
      run: () => addToShopping(item),
    });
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
    <div className="flex flex-col gap-8">
      {/* At-a-glance summary */}
      <ul aria-label="Summary" className="grid grid-cols-3 gap-2 sm:gap-3">
        {BUCKETS.map((b) => (
          <li key={b.key}>
            <a
              href={`#bucket-${b.key}`}
              className={`${b.chip} flex flex-col gap-0.5 rounded-2xl px-3 py-3 text-ink shadow-soft transition duration-200 hover:-translate-y-0.5 hover:shadow-soft-lg sm:px-4`}
            >
              <span className="font-display text-3xl leading-none font-semibold sm:text-4xl">{counts[b.key]}</span>
              <span className="text-xs leading-tight font-medium sm:text-sm">{b.title}</span>
            </a>
          </li>
        ))}
      </ul>

      <QuickAdd defaults={defaults} onPick={quickAdd} justAdded={justAdded} />

      <section aria-labelledby="list-title" className="flex flex-col gap-4">
        <h2 id="list-title" className="font-display text-3xl font-semibold">
          In your kitchen
        </h2>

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
            <p className="mt-1 text-ink-soft">
              Just went shopping? <Link href="/pantry/scan" className="font-semibold underline">Scan your receipt</Link>, or tap a
              quick-add tile above.
            </p>
          </div>
        ) : (
          <>
            {BUCKETS.map((b) => {
              const group = visible.filter((i) => bucketOf(i.expires_on) === b.key);
              return (
                <div key={b.key} id={`bucket-${b.key}`} className="flex scroll-mt-6 flex-col gap-2.5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold">
                    <span className={`${b.chip} size-2.5 rounded-full`} aria-hidden />
                    {b.title}
                    <span className="rounded-full bg-ink/10 px-2 text-xs">{group.length}</span>
                  </h3>
                  {group.length === 0 ? (
                    <p className="px-1 pb-2 text-sm text-ink-soft">{b.empty}</p>
                  ) : (
                    <ul className="flex flex-col gap-2.5">
                      {group.map((item) => (
                        <ItemRow
                          key={item.id}
                          item={item}
                          onOpen={() => setSheet({ mode: "edit", item })}
                          onFinish={(s) => finish(item, s)}
                        />
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
            <p className="text-center text-xs text-ink-soft">Tip: swipe an item left to mark it used or tossed.</p>
          </>
        )}
      </section>

      {/* Primary action — thumb-reachable */}
      <div className="fixed right-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-10 flex items-center gap-2 sm:right-8">
        <Link
          href="/pantry/scan"
          className="inline-flex min-h-14 items-center gap-2 rounded-full bg-lilac px-5 font-semibold text-ink shadow-soft-lg transition duration-200 hover:-translate-y-0.5"
        >
          <ScanLine className="size-5" aria-hidden />
          Scan receipt
        </Link>
        <button
          type="button"
          onClick={() => setSheet({ mode: "add" })}
          className="inline-flex min-h-14 items-center gap-2 rounded-full bg-tomato px-6 font-semibold text-ink shadow-soft-lg transition duration-200 hover:-translate-y-0.5"
        >
          <Plus className="size-5" aria-hidden />
          Add item
        </button>
      </div>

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

      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-40 z-20 flex justify-center px-4">
        {toast && (
          <div className="pointer-events-auto flex items-center gap-3 rounded-full bg-ink py-1.5 pr-1.5 pl-5 text-sm font-medium text-cream shadow-soft-lg">
            <span className="py-1">{toast.msg}</span>
            {toast.action && (
              <button
                type="button"
                onClick={toast.action.run}
                className="min-h-9 rounded-full bg-sunflower px-4 font-semibold text-ink"
              >
                {toast.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
