"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ExternalLink, Loader2, Shuffle, Sparkles } from "lucide-react";
import { DIET_GOALS, imageUrl, TIERS, type DietGoal } from "@/lib/recipes";
import type { MealPlan } from "@/lib/recipe-service";
import { AddMissingButton } from "./AddMissingButton";

type Prefs = { goal: DietGoal; budget: number; prefer: boolean };
const DEFAULTS: Prefs = { goal: "balanced", budget: 75, prefer: true };
const KEY = "pantrypal.mealplan.prefs";
const BUDGETS = [40, 60, 75, 100, 150];

function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : DEFAULTS;
  } catch {
    return DEFAULTS;
  }
}

export function MealPlanner() {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  const [plan, setPlan] = useState<MealPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Restore saved preferences after mount (avoids hydration mismatch).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore from localStorage
    setPrefs(loadPrefs());
  }, []);

  function update(p: Partial<Prefs>) {
    const next = { ...prefs, ...p };
    setPrefs(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable — fine */
    }
  }

  async function generate(seed = Date.now() % 100000) {
    setLoading(true);
    setError(null);
    try {
      const q = new URLSearchParams({
        goal: prefs.goal,
        budget: String(prefs.budget),
        prefer: prefs.prefer ? "1" : "0",
        seed: String(seed),
      });
      const res = await fetch(`/api/meal-plan?${q}`);
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? `Error ${res.status}`);
      setPlan(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  const allMissing = plan?.days.flatMap((d) => d.recipe.missing) ?? [];
  const pct = plan ? Math.min(100, Math.round((plan.total / plan.budget) * 100)) : 0;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 rounded-blob bg-card p-5 shadow-soft sm:p-6">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Diet goal</legend>
          <div className="flex flex-wrap gap-2">
            {DIET_GOALS.map((g) => (
              <label
                key={g.key}
                title={g.note}
                className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium transition has-focus-visible:outline-3 has-focus-visible:outline-sky ${
                  prefs.goal === g.key ? "border-transparent bg-lilac" : "border-ink/15 hover:bg-ink/5"
                }`}
              >
                <input
                  type="radio"
                  name="goal"
                  className="sr-only"
                  checked={prefs.goal === g.key}
                  onChange={() => update({ goal: g.key })}
                />
                {g.label}
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-ink-soft">{DIET_GOALS.find((g) => g.key === prefs.goal)?.note}</p>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Weekly grocery budget (for 7 dinners)</legend>
          <div className="flex flex-wrap items-center gap-2">
            {BUDGETS.map((b) => (
              <button
                key={b}
                type="button"
                aria-pressed={prefs.budget === b}
                onClick={() => update({ budget: b })}
                className={`min-h-11 rounded-full px-4 text-sm font-medium transition ${
                  prefs.budget === b ? "bg-sky" : "border border-ink/15 hover:bg-ink/5"
                }`}
              >
                ${b}
              </button>
            ))}
            <label className="inline-flex min-h-11 items-center gap-1 rounded-full border border-ink/15 pr-2 pl-4 text-sm">
              $
              <input
                type="number"
                inputMode="numeric"
                min={10}
                max={1000}
                aria-label="Custom weekly budget in dollars"
                value={prefs.budget}
                onChange={(e) => update({ budget: Math.max(10, Number(e.target.value) || 10) })}
                className="w-16 bg-transparent py-2 outline-none"
              />
            </label>
          </div>
        </fieldset>

        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl bg-cream px-4 py-3">
          <span>
            <span className="block text-sm font-semibold">Prefer my ingredients</span>
            <span className="block text-xs text-ink-soft">Lean toward meals that use what&rsquo;s expiring soon</span>
          </span>
          <input
            type="checkbox"
            checked={prefs.prefer}
            onChange={(e) => update({ prefer: e.target.checked })}
            className="size-6 accent-tomato"
          />
        </label>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => generate()}
            disabled={loading}
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-tomato px-6 font-semibold text-ink shadow-soft transition duration-200 hover:-translate-y-0.5 hover:shadow-soft-lg disabled:opacity-70"
          >
            {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Sparkles className="size-4" aria-hidden />}
            {plan ? "Make a new plan" : "Plan my week"}
          </button>
          {plan && (
            <button
              type="button"
              onClick={() => generate(plan.seed + 1)}
              disabled={loading}
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-card px-5 font-medium shadow-soft transition hover:-translate-y-0.5"
            >
              <Shuffle className="size-4" aria-hidden />
              Shuffle
            </button>
          )}
        </div>
        {error && (
          <p role="alert" className="rounded-2xl bg-tomato/20 px-4 py-3 text-sm">
            {error}
          </p>
        )}
      </div>

      {plan && (
        <div className="flex flex-col gap-4" aria-live="polite">
          <div className="rounded-blob bg-card p-5 shadow-soft">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-semibold">
                ≈ ${plan.total.toFixed(0)} to buy <span className="font-normal text-ink-soft">of your ${plan.budget} budget</span>
              </p>
              <p className="text-sm text-ink-soft">{DIET_GOALS.find((g) => g.key === plan.goal)?.label}</p>
            </div>
            <div
              className="mt-3 h-3 overflow-hidden rounded-full bg-ink/10"
              role="meter"
              aria-valuemin={0}
              aria-valuemax={plan.budget}
              aria-valuenow={plan.total}
              aria-label="Estimated spend against budget"
            >
              <div className={`h-full rounded-full ${plan.overBudget ? "bg-tomato" : "bg-mint"}`} style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-2 text-xs text-ink-soft">
              {plan.overBudget
                ? "Over budget even with the cheapest matches. Try a higher budget or turn on “Prefer my ingredients.”"
                : "Rough US grocery estimate for ingredients you don’t already have. Salt, pepper, oil, flour and sugar are assumed."}
            </p>
            <div className="mt-3">
              <AddMissingButton names={allMissing} label="Add the week's shopping to my list" />
            </div>
          </div>

          <ol className="flex flex-col gap-2.5">
            {plan.days.map(({ day, recipe: r }) => {
              const tier = TIERS.find((t) => t.key === r.tier)!;
              return (
                <li key={day} className="flex items-center gap-3 rounded-2xl bg-card p-3 shadow-soft">
                  <span className="relative size-14 shrink-0 overflow-hidden rounded-2xl bg-lilac/40">
                    {r.thumb && (
                      <Image src={imageUrl(r.thumb, "small")} alt="" fill sizes="56px" className="object-cover" />
                    )}
                    <span className="absolute inset-x-0 bottom-0 bg-ink/70 py-0.5 text-center text-[11px] font-semibold text-cream">
                      {day}
                    </span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex max-w-full items-center gap-1.5 font-semibold hover:underline"
                    >
                      <span className="truncate">{r.name}</span>
                      <ExternalLink className="size-3.5 shrink-0" aria-hidden />
                      <span className="sr-only">(opens in a new tab)</span>
                    </a>
                    <p className="text-xs text-ink-soft">
                      {r.popular && r.hardToFind.length === 0 && "★ Familiar · "}≈ {r.minutes} min · {r.diet} · ≈ $
                      {r.toBuy.toFixed(0)} to buy
                      {r.usesExpiring.length > 0 && ` · uses your ${r.usesExpiring.join(", ")}`}
                    </p>
                  </div>
                  <span className={`${tier.chip} shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold`}>{tier.title}</span>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </div>
  );
}
