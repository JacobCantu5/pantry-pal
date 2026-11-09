"use client";

import { useState } from "react";
import { TIERS, type RecipeMatch, type Tier } from "@/lib/recipes";
import { RecipeCard } from "./RecipeCard";

const PER_TIER = 6;

export function RecipeTiers({ recipes }: { recipes: RecipeMatch[] }) {
  const [tier, setTier] = useState<Tier>("basic");
  const [showAll, setShowAll] = useState(false);
  const counts = Object.fromEntries(TIERS.map((t) => [t.key, recipes.filter((r) => r.tier === t.key).length]));
  const list = recipes.filter((r) => r.tier === tier);
  const active = TIERS.find((t) => t.key === tier)!;

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label="Difficulty" className="grid grid-cols-3 gap-2">
        {TIERS.map((t) => {
          const selected = t.key === tier;
          return (
            <button
              key={t.key}
              role="tab"
              aria-selected={selected}
              aria-controls="tier-panel"
              onClick={() => {
                setTier(t.key);
                setShowAll(false);
              }}
              className={`flex min-h-12 flex-col items-center justify-center rounded-2xl px-2 py-2 text-sm font-semibold text-ink transition duration-200 ${
                selected ? `${t.chip} shadow-soft` : "bg-card shadow-soft hover:-translate-y-0.5"
              }`}
            >
              {t.title}
              <span className="text-xs font-medium opacity-80">{counts[t.key]} recipes</span>
            </button>
          );
        })}
      </div>

      <div id="tier-panel" role="tabpanel" className="flex flex-col gap-4">
        <p className="text-sm text-ink-soft">{active.blurb} Times and tools are estimated from the recipe text.</p>
        {list.length === 0 ? (
          <p className="rounded-blob bg-card p-6 text-center text-ink-soft shadow-soft">
            No {active.title.toLowerCase()} matches right now. Try another tab, or add more to your kitchen.
          </p>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {(showAll ? list : list.slice(0, PER_TIER)).map((r) => (
              <RecipeCard key={r.id} recipe={r} />
            ))}
          </div>
        )}
        {list.length > PER_TIER && !showAll && (
          <button
            type="button"
            onClick={() => setShowAll(true)}
            className="self-center rounded-full bg-card px-5 py-2.5 text-sm font-medium shadow-soft hover:-translate-y-0.5"
          >
            Show {list.length - PER_TIER} more
          </button>
        )}
      </div>
    </div>
  );
}
