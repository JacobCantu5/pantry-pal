"use client";

import { useState } from "react";
import { Check, Loader2, Trash } from "lucide-react";
import { LOCATIONS, type Item, type Location } from "@/lib/pantry";

export type ItemDraft = {
  name: string;
  quantity: number;
  unit: string | null;
  location: Location;
  expires_on: string | null;
  category: string | null;
};

const field =
  "min-h-12 w-full rounded-2xl border border-ink/15 bg-cream px-4 text-base outline-none transition focus:border-sky";

export function ItemForm({
  initial,
  onSave,
  onFinish,
  onDelete,
}: {
  initial?: Item;
  onSave: (draft: ItemDraft) => Promise<void>;
  onFinish?: (status: "used" | "tossed") => Promise<void>;
  onDelete?: () => Promise<void>;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [quantity, setQuantity] = useState(String(initial?.quantity ?? 1));
  const [unit, setUnit] = useState(initial?.unit ?? "");
  const [location, setLocation] = useState<Location>(initial?.location ?? "fridge");
  const [expires, setExpires] = useState(initial?.expires_on ?? "");
  const [busy, setBusy] = useState(false);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const q = Number(quantity);
        run(() =>
          onSave({
            name: name.trim(),
            quantity: Number.isFinite(q) && q > 0 ? q : 1,
            unit: unit.trim() || null,
            location,
            expires_on: expires || null,
            category: initial?.category ?? null,
          }),
        );
      }}
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor="item-name" className="text-sm font-medium">
          What is it?
        </label>
        <input
          id="item-name"
          required
          maxLength={80}
          autoFocus={!initial}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Greek yogurt"
          className={field}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="item-qty" className="text-sm font-medium">
            Amount
          </label>
          <input
            id="item-qty"
            type="number"
            inputMode="decimal"
            min="0.1"
            step="any"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className={field}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="item-unit" className="text-sm font-medium">
            Unit <span className="font-normal text-ink-soft">(optional)</span>
          </label>
          <input
            id="item-unit"
            value={unit}
            maxLength={20}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="pack, lb, L"
            className={field}
          />
        </div>
      </div>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-medium">Where is it?</legend>
        <div className="grid grid-cols-3 gap-2">
          {LOCATIONS.map((l) => (
            <label
              key={l.value}
              className={`flex min-h-11 items-center justify-center rounded-full border text-sm font-medium transition has-focus-visible:outline-3 has-focus-visible:outline-sky ${
                location === l.value ? "border-transparent bg-sky" : "border-ink/15 bg-card hover:bg-ink/5"
              }`}
            >
              <input
                type="radio"
                name="location"
                value={l.value}
                checked={location === l.value}
                onChange={() => setLocation(l.value)}
                className="sr-only"
              />
              {l.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="item-expires" className="text-sm font-medium">
          Use by <span className="font-normal text-ink-soft">(optional)</span>
        </label>
        <input
          id="item-expires"
          type="date"
          value={expires}
          onChange={(e) => setExpires(e.target.value)}
          className={field}
        />
      </div>

      <button
        type="submit"
        disabled={busy || !name.trim()}
        className="mt-1 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-tomato px-6 font-semibold text-ink shadow-soft transition duration-200 hover:-translate-y-0.5 hover:shadow-soft-lg disabled:translate-y-0 disabled:opacity-60"
      >
        {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />}
        {initial ? "Save changes" : "Add to kitchen"}
      </button>

      {initial && onFinish && onDelete && (
        <div className="flex flex-col gap-2 border-t border-ink/10 pt-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => run(() => onFinish("used"))}
              className="min-h-11 rounded-full bg-mint font-medium text-ink transition hover:-translate-y-0.5 hover:shadow-soft"
            >
              Used it up
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => run(() => onFinish("tossed"))}
              className="min-h-11 rounded-full bg-sunflower font-medium text-ink transition hover:-translate-y-0.5 hover:shadow-soft"
            >
              Tossed it
            </button>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => run(onDelete)}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full text-sm font-medium text-ink-soft hover:bg-ink/5"
          >
            <Trash className="size-4" aria-hidden />
            Delete (added by mistake)
          </button>
        </div>
      )}
    </form>
  );
}
