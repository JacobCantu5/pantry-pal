import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SAVED_COLUMNS, type SavedRecipe } from "@/lib/saved";
import { SavedList } from "@/components/recipes/SavedList";

export const metadata = { title: "Saved recipes · Pantry Pal" };

export default function SavedPage() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-4 sm:grid-cols-2" aria-busy="true" aria-label="Loading saved recipes">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-blob bg-ink/5" />
          ))}
        </div>
      }
    >
      <Saved />
    </Suspense>
  );
}

async function Saved() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data, error } = await supabase.from("saved_recipes").select(SAVED_COLUMNS).order("created_at", { ascending: false });
  if (error) {
    return <p className="rounded-2xl bg-sunflower/50 px-4 py-3 text-sm">Couldn&rsquo;t load saved recipes: {error.message}</p>;
  }
  return <SavedList initial={(data ?? []) as SavedRecipe[]} />;
}
