"use client";

import { useMemo, useState } from "react";
import { Globe, MapPin, LayoutGrid, type LucideIcon } from "lucide-react";
import { regionOf, TIERS, type Region, type RecipeMatch, type Tier } from "@/lib/recipes";
import { RecipeCard } from "./RecipeCard";

const PER_TIER = 6;
const REGIONS: { key: Region; label: string; icon: LucideIcon }[] = [
  { key: "all", label: "All", icon: LayoutGrid },
  { key: "domestic", label: "Domestic (US)", icon: MapPin },
  { key: "international", label: "International", icon: Globe },
];

export function RecipeTiers({ recipes, savedIds }: { recipes: RecipeMatch[]; savedIds: string[] }) {
  const [region, setRegion] = useState<Region>("all");
  const [tier, setTier] = useState<Tier>("basic");
  const [showAll, setShowAll] = useState(false);
  const saved = useMemo(() => new Set(savedIds), [savedIds]);

  const inRegion = recipes.filter((r) => region === "all" || regionOf(r.area) === region);
  const counts = Object.fromEntries(TIERS.map((t) => [t.key, inRegion.filter((r) => r.tier === t.key).length]));
  const list = inRegion.filter((r) => r.tier === tier);
  const active = TIERS.find((t) => t.key === tier)!;

  return (
    <div className="flex flex-col gap-4">
      <div role="radiogroup" aria-label="Cuisine" className="flex gap-2 overflow-x-auto pb-1">
        {REGIONS.map((r) => {
          const selected = r.key === region;
          return (
            <button
              key={r.key}
              role="radio"
              aria-checked={selected}
              onClick={() => {
                setRegion(r.key);
                setShowAll(false);
              }}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium transition ${
                selected ? "bg-ink text-cream" : "bg-card text-ink shadow-soft hover:-translate-y-0.5"
              }`}
            >
              <r.icon className="size-4" aria-hidden />
              {r.label}
            </button>
          );
        })}
      </div>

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
            No {active.title.toLowerCase()} matches here right now. Try another tab or cuisine.
          </p>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {(showAll ? list : list.slice(0, PER_TIER)).map((r) => (
              <RecipeCard key={r.id} recipe={r} saved={saved.has(r.id)} />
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
