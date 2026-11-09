"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Clock, Download, ExternalLink, NotebookPen, PenLine, Plus, Star } from "lucide-react";
import { imageUrl, TIERS } from "@/lib/recipes";
import { downloadText, recipeToText, type SavedRecipe } from "@/lib/saved";

type Filter = "all" | "mealdb" | "custom";

export function SavedList({ initial }: { initial: SavedRecipe[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const list = initial.filter((r) => filter === "all" || r.source === filter);
  const mine = initial.filter((r) => r.source === "custom").length;

  function downloadAll() {
    const text = list.map(recipeToText).join("\n\n" + "=".repeat(40) + "\n\n");
    downloadText("pantry-pal-recipes.txt", text);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/recipes/saved/new"
          className="inline-flex min-h-12 items-center gap-2 rounded-full bg-tomato px-5 font-semibold text-ink shadow-soft transition hover:-translate-y-0.5 hover:shadow-soft-lg"
        >
          <Plus className="size-4" aria-hidden />
          Write or add a recipe
        </Link>
        {list.length > 0 && (
          <button
            type="button"
            onClick={downloadAll}
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-card px-5 font-medium shadow-soft transition hover:-translate-y-0.5"
          >
            <Download className="size-4" aria-hidden />
            Download {filter === "all" ? "all" : "these"} ({list.length})
          </button>
        )}
      </div>

      {initial.length > 0 && (
        <div role="radiogroup" aria-label="Show" className="flex gap-2 overflow-x-auto pb-1">
          {(
            [
              ["all", `All (${initial.length})`],
              ["mealdb", `Starred (${initial.length - mine})`],
              ["custom", `My recipes (${mine})`],
            ] as [Filter, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              role="radio"
              aria-checked={filter === key}
              onClick={() => setFilter(key)}
              className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-medium transition ${
                filter === key ? "bg-ink text-cream" : "bg-card shadow-soft hover:-translate-y-0.5"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {list.length === 0 ? (
        <div className="rounded-blob bg-card p-8 text-center shadow-soft">
          <Star className="mx-auto mb-2 size-8 text-ink/40" aria-hidden />
          <p className="font-display text-2xl font-semibold">
            {initial.length === 0 ? "No saved recipes yet" : "Nothing in this view"}
          </p>
          <p className="mt-1 text-ink-soft">
            Tap the star on any recipe to save it here, or write down your own.
          </p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {list.map((r) => {
            const tier = TIERS.find((t) => t.key === r.tier);
            return (
              <li key={r.id}>
                <Link
                  href={`/recipes/saved/${r.id}`}
                  className="flex h-full gap-4 rounded-blob bg-card p-3 shadow-soft transition duration-200 hover:-translate-y-0.5 hover:shadow-soft-lg"
                >
                  <span className="relative grid size-24 shrink-0 place-items-center overflow-hidden rounded-2xl bg-lilac/40">
                    {r.image_url ? (
                      <Image src={imageUrl(r.image_url, "small")} alt="" fill sizes="96px" className="object-cover" />
                    ) : (
                      <NotebookPen className="size-8 text-ink/70" aria-hidden />
                    )}
                  </span>
                  <span className="flex min-w-0 flex-col gap-1.5 py-1">
                    <span className="font-display text-xl leading-tight font-semibold">{r.title}</span>
                    <span className="flex flex-wrap gap-1.5 text-xs font-medium">
                      {r.source === "custom" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-lilac/40 px-2 py-0.5">
                          <PenLine className="size-3" aria-hidden />
                          My recipe
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sunflower/60 px-2 py-0.5">
                          <Star className="size-3 fill-ink" aria-hidden />
                          Starred
                        </span>
                      )}
                      {r.minutes && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-cream px-2 py-0.5">
                          <Clock className="size-3" aria-hidden />
                          {r.minutes} min
                        </span>
                      )}
                      {tier && <span className={`${tier.chip} rounded-full px-2 py-0.5`}>{tier.title}</span>}
                      {r.source_url && r.source === "custom" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky/30 px-2 py-0.5">
                          <ExternalLink className="size-3" aria-hidden />
                          Has link
                        </span>
                      )}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
