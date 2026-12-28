"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Loader2, Plus, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { addDaysISO, LOCATIONS, type Location, type ShelfDefault } from "@/lib/pantry";
import { SHOPPING_COLUMNS, sortShopping, type ShoppingItem } from "@/lib/shopping";
import { useServerList } from "@/lib/use-server-list";

export function ShoppingView({
  userId,
  initialItems,
  defaults,
}: {
  userId: string;
  initialItems: ShoppingItem[];
  defaults: ShelfDefault[];
}) {
  const supabase = useMemo(() => createClient(), []);
  const [items, setItems] = useServerList<ShoppingItem>(initialItems);
  const [draft, setDraft] = useState("");
  const [adding, setAdding] = useState(false);
  const [moving, setMoving] = useState<string | null>(null); // id showing "Move to pantry?"
  const [toast, setToast] = useState<string | null>(null);

  const sorted = useMemo(() => [...items].sort(sortShopping), [items]);
  const toBuy = items.filter((i) => !i.checked).length;
  const checkedCount = items.length - toBuy;
  const defaultFor = (name: string) => defaults.find((d) => d.name.toLowerCase() === name.trim().toLowerCase());

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  }

  // Realtime: keep the list in sync across your devices.
  useEffect(() => {
    const upsert = (row: ShoppingItem) =>
      setItems((prev) => (prev.some((i) => i.id === row.id) ? prev.map((i) => (i.id === row.id ? row : i)) : [...prev, row]));
    const channel = supabase
      .channel(`shopping:${userId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "shopping_items", filter: `user_id=eq.${userId}` },
        (p) => upsert(p.new as ShoppingItem),
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "shopping_items", filter: `user_id=eq.${userId}` },
        (p) => upsert(p.new as ShoppingItem),
      )
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "shopping_items" }, (p) => {
        const id = (p.old as { id?: string }).id;
        if (id) setItems((prev) => prev.filter((i) => i.id !== id));
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, userId, setItems]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const name = draft.trim();
    if (!name) return;
    setAdding(true);
    const { data, error } = await supabase.from("shopping_items").insert({ name }).select(SHOPPING_COLUMNS).single();
    setAdding(false);
    if (error) return flash(`Couldn't add: ${error.message}`);
    setItems((prev) => (prev.some((i) => i.id === data.id) ? prev : [...prev, data as ShoppingItem]));
    setDraft("");
  }

  async function toggle(item: ShoppingItem) {
    const checked = !item.checked;
    const patch = { checked, checked_at: checked ? new Date().toISOString() : null };
    setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, ...patch } : i)));
    setMoving(checked ? item.id : null);
    const { error } = await supabase.from("shopping_items").update(patch).eq("id", item.id);
    if (error) {
      setItems((prev) => prev.map((i) => (i.id === item.id ? item : i)));
      flash(`Couldn't update: ${error.message}`);
    }
  }

  async function remove(ids: string[]) {
    const before = items;
    setItems((prev) => prev.filter((i) => !ids.includes(i.id)));
    const { error } = await supabase.from("shopping_items").delete().in("id", ids);
    if (error) {
      setItems(before);
      flash(`Couldn't remove: ${error.message}`);
    }
  }

  async function moveToPantry(item: ShoppingItem, location: Location) {
    setMoving(null);
    const d = defaultFor(item.name);
    const { error } = await supabase.from("items").insert({
      name: item.name,
      quantity: item.quantity,
      unit: item.unit,
      category: d?.category ?? null,
      location,
      expires_on: d ? addDaysISO(d.days) : null,
    });
    if (error) return flash(`Couldn't move: ${error.message}`);
    await remove([item.id]);
    flash(`${item.name} moved to your ${location}`);
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="-mt-3 text-ink-soft">
        {toBuy === 0 ? "All done — nothing left to buy." : `${toBuy} item${toBuy === 1 ? "" : "s"} to buy`}
      </p>

      <form onSubmit={add} className="flex gap-2">
        <label htmlFor="shop-add" className="sr-only">
          Add to shopping list
        </label>
        <input
          id="shop-add"
          value={draft}
          maxLength={80}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add something…"
          autoComplete="off"
          enterKeyHint="done"
          className="min-h-12 min-w-0 flex-1 rounded-full border border-ink/15 bg-card px-5 text-base shadow-soft outline-none transition focus:border-sky"
        />
        <button
          type="submit"
          disabled={adding || !draft.trim()}
          aria-label="Add"
          className="grid size-12 shrink-0 place-items-center rounded-full bg-tomato text-ink shadow-soft transition duration-200 hover:-translate-y-0.5 hover:shadow-soft-lg disabled:translate-y-0 disabled:opacity-60"
        >
          {adding ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Plus className="size-5" aria-hidden />}
        </button>
      </form>

      {sorted.length === 0 ? (
        <div className="rounded-blob bg-card p-8 text-center shadow-soft">
          <p className="font-display text-2xl font-semibold">Your list is empty</p>
          <p className="mt-1 text-ink-soft">
            Add things above, or tap &ldquo;Add to list&rdquo; when you use something up in your kitchen.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {sorted.map((item) => (
            <li key={item.id} className="overflow-hidden rounded-2xl bg-card shadow-soft">
              <div className="flex items-center gap-3 px-3 py-2">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={item.checked}
                  aria-label={`${item.checked ? "Uncheck" : "Check off"} ${item.name}`}
                  onClick={() => toggle(item)}
                  className={`grid size-11 shrink-0 place-items-center rounded-full border-2 transition duration-200 ${
                    item.checked ? "border-transparent bg-mint" : "border-ink/20 hover:border-ink/40"
                  }`}
                >
                  {item.checked && <Check className="size-5 text-ink" aria-hidden />}
                </button>
                <span
                  className={`min-w-0 flex-1 truncate font-medium ${item.checked ? "text-ink-soft line-through" : ""}`}
                >
                  {item.name}
                  {(item.quantity !== 1 || item.unit) && (
                    <span className="ml-1.5 text-sm font-normal text-ink-soft">
                      {item.quantity}
                      {item.unit ? ` ${item.unit}` : ""}
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => remove([item.id])}
                  aria-label={`Remove ${item.name}`}
                  className="grid size-11 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-ink/5"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </div>

              {moving === item.id && item.checked && (
                <div className="flex flex-col gap-2 border-t border-ink/10 bg-mint/20 px-4 py-3">
                  <p className="text-sm font-medium">Bought it — move to your kitchen?</p>
                  <div className="flex flex-wrap gap-2">
                    {LOCATIONS.map((l) => (
                      <button
                        key={l.value}
                        type="button"
                        onClick={() => moveToPantry(item, l.value)}
                        className="min-h-11 rounded-full bg-card px-4 text-sm font-medium shadow-soft transition hover:-translate-y-0.5"
                      >
                        {l.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setMoving(null)}
                      className="min-h-11 rounded-full px-4 text-sm font-medium text-ink-soft hover:bg-ink/5"
                    >
                      Not now
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {checkedCount > 0 && (
        <button
          type="button"
          onClick={() => remove(items.filter((i) => i.checked).map((i) => i.id))}
          className="self-center rounded-full px-5 py-2.5 text-sm font-medium text-ink-soft hover:bg-ink/5"
        >
          Clear {checkedCount} checked
        </button>
      )}

      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-20 flex justify-center px-4">
        {toast && (
          <p className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-cream shadow-soft-lg">{toast}</p>
        )}
      </div>
    </div>
  );
}
