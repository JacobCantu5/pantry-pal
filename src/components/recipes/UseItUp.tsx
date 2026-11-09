"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, Plus, Search, X } from "lucide-react";
import { freshness } from "@/lib/pantry";
import type { RecipeMatch, UserItem } from "@/lib/recipes";
import { RecipeCard } from "./RecipeCard";

type Result = RecipeMatch & { hits: string[] };

export function UseItUp({ kitchen, savedIds }: { kitchen: UserItem[]; savedIds: string[] }) {
  const saved = useMemo(() => new Set(savedIds), [savedIds]);
  const [selected, setSelected] = useState<string[]>(() => kitchen.filter((i) => i.urgent).map((i) => i.name).slice(0, 4));
  const [extra, setExtra] = useState("");
  const [results, setResults] = useState<Result[] | null>(null);
  const [unknown, setUnknown] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggle = (name: string) =>
    setSelected((s) => (s.includes(name) ? s.filter((n) => n !== name) : s.length >= 6 ? s : [...s, name]));

  const search = useCallback(async (terms: string[]) => {
    if (terms.length === 0) {
      setResults(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const q = new URLSearchParams();
      terms.forEach((t) => q.append("i", t));
      const res = await fetch(`/api/recipes/search?${q}`);
      if (!res.ok) throw new Error(`Search failed (${res.status})`);
      const data = (await res.json()) as { results: Result[]; unknown: string[] };
      setResults(data.results);
      setUnknown(data.unknown);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Search failed");
    } finally {
      setLoading(false);
    }
  }, []);

  // Search once on arrival with the pre-selected expiring items.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch on mount
    if (selected.length) search(selected);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function addExtra(e: React.FormEvent) {
    e.preventDefault();
    const name = extra.trim();
    if (!name || selected.some((s) => s.toLowerCase() === name.toLowerCase())) return;
    setSelected((s) => (s.length >= 6 ? s : [...s, name]));
    setExtra("");
  }

  const custom = selected.filter((s) => !kitchen.some((k) => k.name === s));
  const best = results?.filter((r) => r.hits.length === selected.length && selected.length > 1) ?? [];
  const rest = results?.filter((r) => !best.includes(r)) ?? [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 rounded-blob bg-card p-5 shadow-soft">
        {kitchen.length > 0 ? (
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">From your kitchen</legend>
            <div className="flex flex-wrap gap-2">
              {kitchen.map((i) => {
                const on = selected.includes(i.name);
                const f = freshness(i.expires_on ?? null);
                return (
                  <button
                    key={i.name}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(i.name)}
                    className={`inline-flex min-h-11 items-center gap-2 rounded-full border pr-2 pl-4 text-sm font-medium transition ${
                      on ? "border-transparent bg-sky" : "border-ink/15 hover:bg-ink/5"
                    }`}
                  >
                    {i.name}
                    <span className={`${f.chip} rounded-full px-2 py-0.5 text-[11px] font-semibold`}>{f.label}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        ) : (
          <p className="text-sm text-ink-soft">Your kitchen is empty — type ingredients below to search.</p>
        )}

        <form onSubmit={addExtra} className="flex gap-2">
          <label htmlFor="extra-ing" className="sr-only">
            Add another ingredient
          </label>
          <input
            id="extra-ing"
            value={extra}
            maxLength={40}
            onChange={(e) => setExtra(e.target.value)}
            placeholder="Add another ingredient…"
            className="min-h-11 min-w-0 flex-1 rounded-full border border-ink/15 bg-cream px-4 text-base outline-none focus:border-sky"
          />
          <button
            type="submit"
            aria-label="Add ingredient"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-card shadow-soft hover:-translate-y-0.5"
          >
            <Plus className="size-5" aria-hidden />
          </button>
        </form>

        {custom.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {custom.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => toggle(c)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-sky px-3 text-sm font-medium"
                aria-label={`Remove ${c}`}
              >
                {c}
                <X className="size-3.5" aria-hidden />
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => search(selected)}
            disabled={loading || selected.length === 0}
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-tomato px-6 font-semibold text-ink shadow-soft transition hover:-translate-y-0.5 hover:shadow-soft-lg disabled:opacity-60"
          >
            {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Search className="size-4" aria-hidden />}
            Find recipes
          </button>
          <span className="text-xs text-ink-soft">{selected.length}/6 selected</span>
        </div>
        {error && (
          <p role="alert" className="rounded-2xl bg-tomato/20 px-4 py-3 text-sm">
            {error}
          </p>
        )}
      </div>

      <div aria-live="polite" className="flex flex-col gap-6">
        {unknown.length > 0 && (
          <p className="rounded-2xl bg-sunflower/40 px-4 py-3 text-sm">
            Couldn&rsquo;t find recipes listing: {unknown.join(", ")}. Try a simpler name (e.g. &ldquo;chicken&rdquo;
            instead of &ldquo;rotisserie chicken&rdquo;).
          </p>
        )}
        {results && results.length === 0 && !loading && (
          <p className="rounded-blob bg-card p-6 text-center text-ink-soft shadow-soft">
            No recipes found for that mix. Try fewer ingredients.
          </p>
        )}
        {best.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="font-display text-3xl font-semibold">Uses everything you picked</h2>
            <div className="grid gap-5 md:grid-cols-2">
              {best.map((r) => (
                <RecipeCard key={r.id} recipe={r} saved={saved.has(r.id)} />
              ))}
            </div>
          </section>
        )}
        {rest.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="font-display text-3xl font-semibold">{best.length ? "Uses some of them" : "Recipes to use them up"}</h2>
            <div className="grid gap-5 md:grid-cols-2">
              {rest.slice(0, 18).map((r) => (
                <div key={r.id} className="flex flex-col gap-1.5">
                  <p className="px-2 text-xs font-medium text-ink-soft">Uses: {r.hits.join(", ")}</p>
                  <RecipeCard recipe={r} saved={saved.has(r.id)} />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
