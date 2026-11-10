"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, ExternalLink, ListPlus, Loader2, Shuffle, Users, UtensilsCrossed } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { DIET_GOALS, type DietGoal } from "@/lib/recipes";
import { AISLE_ORDER, buildGroceryPlan } from "@/lib/grocery-plan";

type Prefs = { goal: DietGoal; budget: number; people: number };
const DEFAULTS: Prefs = { goal: "balanced", budget: 75, people: 2 };
const KEY = "pantrypal.groceryplan.prefs";
const BUDGETS = [40, 60, 75, 100, 150];

function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : DEFAULTS;
  } catch {
    return DEFAULTS;
  }
}

export function GroceryPlanner({ kitchen }: { kitchen: string[] }) {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  const [seed, setSeed] = useState(1);
  const [skipped, setSkipped] = useState<Set<string>>(new Set());
  const [send, setSend] = useState<"idle" | "busy" | "done" | "error">("idle");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore from localStorage
    setPrefs(loadPrefs());
  }, []);

  const plan = useMemo(() => buildGroceryPlan({ ...prefs, seed }, kitchen), [prefs, seed, kitchen]);

  function update(p: Partial<Prefs>) {
    const next = { ...prefs, ...p };
    setPrefs(next);
    setSkipped(new Set());
    setSend("idle");
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable: fine */
    }
  }

  function shuffle() {
    setSeed((s) => s + 1);
    setSkipped(new Set());
    setSend("idle");
  }

  const chosen = plan.items.filter((i) => !skipped.has(i.id));
  const chosenTotal = chosen.reduce((s, i) => s + i.cost, 0);
  const pct = Math.min(100, Math.round((chosenTotal / plan.budget) * 100));
  const left = Math.max(0, plan.budget - chosenTotal);

  async function sendToList() {
    setSend("busy");
    const { error } = await createClient()
      .from("shopping_items")
      .insert(chosen.map((i) => ({ name: i.name, quantity: i.packs, unit: i.packs > 1 ? "packs" : null })));
    setSend(error ? "error" : "done");
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Preferences */}
      <div className="flex flex-col gap-4 rounded-blob bg-card p-5 shadow-soft sm:p-6">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Diet goal</legend>
          <div className="flex flex-wrap gap-2">
            {DIET_GOALS.map((g) => (
              <label
                key={g.key}
                title={g.note}
                className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm font-medium transition has-focus-visible:outline-3 has-focus-visible:outline-sky ${
                  prefs.goal === g.key ? "border-transparent bg-lilac" : "border-ink/15 hover:bg-ink/5"
                }`}
              >
                <input type="radio" name="goal" className="sr-only" checked={prefs.goal === g.key} onChange={() => update({ goal: g.key })} />
                {g.label}
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-ink-soft">{DIET_GOALS.find((g) => g.key === prefs.goal)?.note}</p>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Weekly grocery budget</legend>
          <div className="flex flex-wrap items-center gap-2">
            {BUDGETS.map((b) => (
              <button
                key={b}
                type="button"
                aria-pressed={prefs.budget === b}
                onClick={() => update({ budget: b })}
                className={`min-h-11 rounded-full px-4 text-sm font-medium transition ${prefs.budget === b ? "bg-sky" : "border border-ink/15 hover:bg-ink/5"}`}
              >
                ${b}
              </button>
            ))}
            <label className="inline-flex min-h-11 items-center gap-1 rounded-full border border-ink/15 pr-2 pl-4 text-sm">
              $
              <input
                type="number"
                inputMode="numeric"
                min={20}
                max={500}
                aria-label="Custom weekly budget in dollars"
                value={prefs.budget}
                onChange={(e) => update({ budget: Math.min(500, Math.max(20, Number(e.target.value) || 20)) })}
                className="w-16 bg-transparent py-2 outline-none"
              />
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold">
            <Users className="size-4" aria-hidden />
            People eating
          </legend>
          <div className="flex flex-wrap gap-2">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={prefs.people === n}
                onClick={() => update({ people: n })}
                className={`min-h-11 min-w-11 rounded-full px-3 text-sm font-medium transition ${prefs.people === n ? "bg-mint" : "border border-ink/15 hover:bg-ink/5"}`}
              >
                {n === 6 ? "6+" : n}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      {/* Budget summary */}
      <div className="rounded-blob bg-card p-5 shadow-soft" aria-live="polite">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="font-semibold">
            ≈ ${chosenTotal.toFixed(0)} <span className="font-normal text-ink-soft">of your ${plan.budget} budget</span>
          </p>
          <button
            type="button"
            onClick={shuffle}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-cream px-4 text-sm font-medium shadow-soft transition hover:-translate-y-0.5"
          >
            <Shuffle className="size-4" aria-hidden />
            Shuffle
          </button>
        </div>
        <div
          className="mt-3 h-3 overflow-hidden rounded-full bg-ink/10"
          role="meter"
          aria-valuemin={0}
          aria-valuemax={plan.budget}
          aria-valuenow={Math.round(chosenTotal)}
          aria-label="Estimated spend against budget"
        >
          <div className="h-full rounded-full bg-mint transition-[width]" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-xs text-ink-soft">
          {left >= 5 ? `About $${left.toFixed(0)} left for treats or extras. ` : ""}Estimated US prices; yours may differ. Salt,
          pepper, oil and spices are assumed.
        </p>
        {plan.have.length > 0 && (
          <p className="mt-3 text-sm">
            <span className="font-semibold">Already in your kitchen:</span> <span className="text-ink-soft">{plan.have.join(", ")}</span>
          </p>
        )}
      </div>

      {/* Grocery list by aisle */}
      <section aria-labelledby="list-title" className="flex flex-col gap-4">
        <h2 id="list-title" className="font-display text-3xl font-semibold">
          Your grocery list
        </h2>
        {plan.items.length === 0 ? (
          <p className="rounded-2xl bg-card p-5 text-ink-soft shadow-soft">Try a slightly higher budget to build a list.</p>
        ) : (
          AISLE_ORDER.map((aisle) => {
            const rows = plan.items.filter((i) => i.aisle === aisle);
            if (!rows.length) return null;
            return (
              <div key={aisle} className="flex flex-col gap-2">
                <h3 className="text-sm font-semibold text-ink-soft">{aisle}</h3>
                <ul className="flex flex-col gap-2">
                  {rows.map((i) => {
                    const on = !skipped.has(i.id);
                    return (
                      <li key={i.id}>
                        <label className={`flex cursor-pointer items-start gap-3 rounded-2xl bg-card p-3 shadow-soft transition ${on ? "" : "opacity-55"}`}>
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() => {
                              setSend("idle");
                              setSkipped((s) => {
                                const n = new Set(s);
                                if (n.has(i.id)) n.delete(i.id);
                                else n.add(i.id);
                                return n;
                              });
                            }}
                            className="mt-0.5 size-6 shrink-0 cursor-pointer accent-[#5ED6A9]"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-baseline justify-between gap-2">
                              <span className="font-semibold">
                                {i.name}
                                {i.packs > 1 && <span className="font-normal text-ink-soft"> ×{i.packs}</span>}
                              </span>
                              <span className="shrink-0 text-sm font-medium">${i.cost.toFixed(2)}</span>
                            </span>
                            <span className="block text-xs text-ink-soft">
                              {i.pack} · good for {i.uses.slice(0, 3).join(", ")}
                            </span>
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })
        )}

        {chosen.length > 0 && (
          <div className="sticky bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-10">
            <button
              type="button"
              onClick={sendToList}
              disabled={send === "busy" || send === "done"}
              className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-tomato px-6 font-semibold text-ink shadow-soft-lg transition hover:-translate-y-0.5 disabled:translate-y-0"
            >
              {send === "busy" ? (
                <Loader2 className="size-5 animate-spin" aria-hidden />
              ) : send === "done" ? (
                <Check className="size-5" aria-hidden />
              ) : (
                <ListPlus className="size-5" aria-hidden />
              )}
              {send === "done"
                ? "Added to your Shopping list"
                : send === "error"
                  ? "Couldn't add, try again"
                  : `Add ${chosen.length} items to my Shopping list`}
            </button>
          </div>
        )}
      </section>

      {/* Meal ideas */}
      {plan.ideas.length > 0 && (
        <section aria-labelledby="ideas-title" className="flex flex-col gap-3">
          <div>
            <h2 id="ideas-title" className="font-display text-3xl font-semibold">
              What you can make
            </h2>
            <p className="text-sm text-ink-soft">Ideas only. Mix and match through the week, and tap one for recipes.</p>
          </div>
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {plan.ideas.map((idea) => (
              <li key={idea.name}>
                <a
                  href={idea.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-full gap-3 rounded-2xl bg-card p-3 shadow-soft transition hover:-translate-y-0.5 hover:shadow-soft-lg"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sunflower">
                    <UtensilsCrossed className="size-5 text-ink" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 font-semibold">
                      {idea.name}
                      <ExternalLink className="size-3.5 shrink-0" aria-hidden />
                      <span className="sr-only">(recipes open in a new tab)</span>
                    </span>
                    <span className="block text-xs text-ink-soft">
                      {idea.uses.join(", ")}
                      {idea.fromKitchen.length > 0 && ` + your ${idea.fromKitchen.join(", ")}`}
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
