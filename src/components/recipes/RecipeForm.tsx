"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { TIERS, type Tier } from "@/lib/recipes";
import { ingredientsToLines, parseIngredientLines, SAVED_COLUMNS, type SavedRecipe } from "@/lib/saved";

const field =
  "min-h-12 w-full rounded-2xl border border-ink/15 bg-cream px-4 py-3 text-base outline-none transition focus:border-sky";

/** Create or edit your own recipe (written down, or found online). */
export function RecipeForm({ initial, onDone }: { initial?: SavedRecipe; onDone?: (r: SavedRecipe) => void }) {
  const router = useRouter();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [sourceUrl, setSourceUrl] = useState(initial?.source_url ?? "");
  const [minutes, setMinutes] = useState(initial?.minutes ? String(initial.minutes) : "");
  const [servings, setServings] = useState(initial?.servings ? String(initial.servings) : "");
  const [tier, setTier] = useState<Tier | "">(initial?.tier ?? "");
  const [ingredients, setIngredients] = useState(initial ? ingredientsToLines(initial.ingredients) : "");
  const [instructions, setInstructions] = useState(initial?.instructions ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const url = sourceUrl.trim();
    if (url && !/^https?:\/\//i.test(url)) {
      setError("The link should start with http:// or https://");
      return;
    }
    setBusy(true);
    setError(null);
    const toInt = (s: string) => (s.trim() ? Math.max(1, Math.round(Number(s))) || null : null);
    const payload = {
      title: title.trim(),
      source_url: url || null,
      minutes: toInt(minutes),
      servings: toInt(servings),
      tier: tier || null,
      ingredients: parseIngredientLines(ingredients),
      instructions: instructions.trim() || null,
      notes: notes.trim() || null,
    };
    const supabase = createClient();
    const { data, error } = initial
      ? await supabase.from("saved_recipes").update(payload).eq("id", initial.id).select(SAVED_COLUMNS).single()
      : await supabase
          .from("saved_recipes")
          .insert({ ...payload, source: "custom" })
          .select(SAVED_COLUMNS)
          .single();
    setBusy(false);
    if (error) return setError(error.message);
    if (onDone) onDone(data as SavedRecipe);
    else router.push(`/recipes/saved/${(data as SavedRecipe).id}`);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="r-title" className="text-sm font-medium">
          Recipe name
        </label>
        <input id="r-title" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Grandma's chicken soup" className={field} />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="r-url" className="text-sm font-medium">
          Found it online? <span className="font-normal text-ink-soft">Paste the link (optional)</span>
        </label>
        <input id="r-url" type="url" inputMode="url" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https://…" className={field} />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="r-min" className="text-sm font-medium">
            Minutes
          </label>
          <input id="r-min" type="number" inputMode="numeric" min={1} max={2880} value={minutes} onChange={(e) => setMinutes(e.target.value)} className={field} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="r-serv" className="text-sm font-medium">
            Serves
          </label>
          <input id="r-serv" type="number" inputMode="numeric" min={1} max={100} value={servings} onChange={(e) => setServings(e.target.value)} className={field} />
        </div>
        <div className="col-span-2 flex flex-col gap-1.5 sm:col-span-1">
          <label htmlFor="r-tier" className="text-sm font-medium">
            Difficulty
          </label>
          <select id="r-tier" value={tier} onChange={(e) => setTier(e.target.value as Tier | "")} className={field}>
            <option value="">Not set</option>
            {TIERS.map((t) => (
              <option key={t.key} value={t.key}>
                {t.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="r-ing" className="text-sm font-medium">
          Ingredients <span className="font-normal text-ink-soft">(one per line)</span>
        </label>
        <textarea id="r-ing" rows={6} value={ingredients} onChange={(e) => setIngredients(e.target.value)} placeholder={"2 cups rice\n1 lb chicken thighs\n1 onion"} className={field} />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="r-steps" className="text-sm font-medium">
          Instructions
        </label>
        <textarea id="r-steps" rows={8} maxLength={20000} value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder={"1. Brown the chicken…\n2. Add the onion…"} className={field} />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="r-notes" className="text-sm font-medium">
          Notes <span className="font-normal text-ink-soft">(optional)</span>
        </label>
        <textarea id="r-notes" rows={3} maxLength={5000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Swap in turkey, double the garlic…" className={field} />
      </div>

      {error && (
        <p role="alert" className="rounded-2xl bg-tomato/20 px-4 py-3 text-sm">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy || !title.trim()}
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-tomato px-6 font-semibold text-ink shadow-soft transition duration-200 hover:-translate-y-0.5 hover:shadow-soft-lg disabled:opacity-60"
      >
        {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />}
        {initial ? "Save changes" : "Save recipe"}
      </button>
    </form>
  );
}
