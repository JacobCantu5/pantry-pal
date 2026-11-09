"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Clock, Download, ExternalLink, Pencil, Printer, Trash, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { imageUrl, TIERS } from "@/lib/recipes";
import { downloadText, fileSlug, recipeToText, type SavedRecipe } from "@/lib/saved";
import { AddMissingButton } from "./AddMissingButton";
import { RecipeForm } from "./RecipeForm";

const pill =
  "inline-flex min-h-11 items-center gap-2 rounded-full bg-card px-4 text-sm font-medium shadow-soft transition hover:-translate-y-0.5";

export function SavedDetail({ recipe: initial, missing }: { recipe: SavedRecipe; missing: string[] }) {
  const router = useRouter();
  const [recipe, setRecipe] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const tier = TIERS.find((t) => t.key === recipe.tier);
  const isMine = recipe.source === "custom";

  async function remove() {
    const { error } = await createClient().from("saved_recipes").delete().eq("id", recipe.id);
    if (!error) {
      router.push("/recipes/saved");
      router.refresh();
    }
  }

  if (editing) {
    return (
      <div className="flex flex-col gap-4">
        <button type="button" onClick={() => setEditing(false)} className="inline-flex items-center gap-1.5 self-start py-2 text-sm font-medium hover:underline">
          <ArrowLeft className="size-4" aria-hidden />
          Cancel editing
        </button>
        <div className="rounded-blob bg-card p-5 shadow-soft sm:p-6">
          <h2 className="mb-5 font-display text-3xl font-semibold">Edit recipe</h2>
          <RecipeForm
            initial={recipe}
            onDone={(r) => {
              setRecipe(r);
              setEditing(false);
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <article className="flex flex-col gap-5">
      <Link href="/recipes/saved" className="inline-flex items-center gap-1.5 self-start py-2 text-sm font-medium hover:underline print:hidden">
        <ArrowLeft className="size-4" aria-hidden />
        Saved recipes
      </Link>

      <div className="overflow-hidden rounded-blob bg-card shadow-soft print:shadow-none">
        {recipe.image_url && (
          <div className="relative aspect-[16/8] bg-ink/5 print:hidden">
            <Image src={imageUrl(recipe.image_url, "large")} alt="" fill sizes="(min-width: 768px) 720px, 100vw" className="object-cover" />
          </div>
        )}
        <div className="flex flex-col gap-4 p-5 sm:p-6">
          <div>
            <h2 className="font-display text-4xl leading-tight font-semibold">{recipe.title}</h2>
            <ul className="mt-2 flex flex-wrap gap-1.5 text-xs font-medium">
              {isMine && <li className="rounded-full bg-lilac/40 px-2.5 py-1">My recipe</li>}
              {recipe.minutes && (
                <li className="inline-flex items-center gap-1 rounded-full bg-cream px-2.5 py-1">
                  <Clock className="size-3.5" aria-hidden />
                  {isMine ? "" : "≈ "}
                  {recipe.minutes} min
                </li>
              )}
              {recipe.servings && (
                <li className="inline-flex items-center gap-1 rounded-full bg-cream px-2.5 py-1">
                  <Users className="size-3.5" aria-hidden />
                  Serves {recipe.servings}
                </li>
              )}
              {tier && <li className={`${tier.chip} rounded-full px-2.5 py-1`}>{tier.title}</li>}
              {(recipe.area || recipe.category) && (
                <li className="rounded-full bg-cream px-2.5 py-1">{[recipe.area, recipe.category].filter(Boolean).join(" · ")}</li>
              )}
            </ul>
          </div>

          <div className="flex flex-wrap gap-2 print:hidden">
            {recipe.source_url && (
              <a href={recipe.source_url} target="_blank" rel="noopener noreferrer" className={`${pill} bg-tomato font-semibold`}>
                {isMine ? "Open link" : "Original recipe"}
                <ExternalLink className="size-4" aria-hidden />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            )}
            <button type="button" onClick={() => downloadText(`${fileSlug(recipe.title)}.txt`, recipeToText(recipe))} className={pill}>
              <Download className="size-4" aria-hidden />
              Download
            </button>
            <button type="button" onClick={() => window.print()} className={pill}>
              <Printer className="size-4" aria-hidden />
              Print / PDF
            </button>
            {isMine && (
              <button type="button" onClick={() => setEditing(true)} className={pill}>
                <Pencil className="size-4" aria-hidden />
                Edit
              </button>
            )}
            <AddMissingButton names={missing} label={`Add ${missing.length} missing to list`} />
          </div>

          <section aria-labelledby="ing-h">
            <h3 id="ing-h" className="mb-2 text-sm font-semibold tracking-wide text-ink-soft uppercase">
              Ingredients
            </h3>
            {recipe.ingredients.length ? (
              <ul className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
                {recipe.ingredients.map((i, n) => (
                  <li key={n} className="flex gap-2 border-b border-ink/5 py-1.5">
                    <span className="min-w-16 shrink-0 font-medium">{i.measure}</span>
                    <span>{i.name}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-ink-soft">None listed.</p>
            )}
          </section>

          <section aria-labelledby="steps-h">
            <h3 id="steps-h" className="mb-2 text-sm font-semibold tracking-wide text-ink-soft uppercase">
              Instructions
            </h3>
            {recipe.instructions ? (
              <div className="leading-relaxed whitespace-pre-line">{recipe.instructions}</div>
            ) : (
              <p className="text-ink-soft">
                {recipe.source_url ? "Follow the full recipe at the link above." : "No instructions written yet."}
              </p>
            )}
          </section>

          {recipe.notes && (
            <section aria-labelledby="notes-h" className="rounded-2xl bg-sunflower/30 p-4">
              <h3 id="notes-h" className="mb-1 text-sm font-semibold">
                Notes
              </h3>
              <p className="whitespace-pre-line">{recipe.notes}</p>
            </section>
          )}
        </div>
      </div>

      <div className="flex justify-center print:hidden">
        {confirming ? (
          <div className="flex items-center gap-2 rounded-full bg-card p-1.5 shadow-soft">
            <span className="pl-3 text-sm">Remove this recipe?</span>
            <button type="button" onClick={remove} className="min-h-10 rounded-full bg-tomato px-4 text-sm font-semibold">
              Remove
            </button>
            <button type="button" onClick={() => setConfirming(false)} className="min-h-10 rounded-full px-4 text-sm font-medium hover:bg-ink/5">
              Keep
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirming(true)} className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium text-ink-soft hover:bg-ink/5">
            <Trash className="size-4" aria-hidden />
            Remove from saved
          </button>
        )}
      </div>
    </article>
  );
}
