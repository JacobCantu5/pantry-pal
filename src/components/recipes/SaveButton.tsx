"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Recipe } from "@/lib/recipes";
import { snapshotOf } from "@/lib/saved";

/** Star toggle that saves/unsaves a TheMealDB recipe. */
export function SaveButton({ recipe, initiallySaved }: { recipe: Recipe; initiallySaved: boolean }) {
  const [saved, setSaved] = useState(initiallySaved);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    setBusy(true);
    const supabase = createClient();
    const next = !saved;
    setSaved(next); // optimistic
    const { error } = next
      ? await supabase.from("saved_recipes").upsert(snapshotOf(recipe), { onConflict: "user_id,external_id", ignoreDuplicates: true })
      : await supabase.from("saved_recipes").delete().eq("source", recipe.provider).eq("external_id", recipe.id);
    if (error) setSaved(!next);
    setBusy(false);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${recipe.name} from saved` : `Save ${recipe.name}`}
      className={`grid size-11 place-items-center rounded-full shadow-soft transition duration-200 hover:-translate-y-0.5 ${
        saved ? "bg-sunflower" : "bg-card/95"
      }`}
    >
      <Star className={`size-5 ${saved ? "fill-ink" : ""}`} aria-hidden />
    </button>
  );
}
