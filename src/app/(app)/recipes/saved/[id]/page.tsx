import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { lookupMany } from "@/lib/mealdb";
import { instructionsFor } from "@/lib/spoonacular";
import { getKitchenItems } from "@/lib/kitchen-items";
import { isStaple, itemMatches } from "@/lib/recipes";
import { SAVED_COLUMNS, type SavedRecipe } from "@/lib/saved";
import { SavedDetail } from "@/components/recipes/SavedDetail";

export const metadata = { title: "Recipe · Pantry Pal" };

export default function SavedRecipePage({ params }: PageProps<"/recipes/saved/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-blob bg-ink/5" aria-busy="true" />}>
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({ params }: { params: PageProps<"/recipes/saved/[id]">["params"] }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data } = await supabase.from("saved_recipes").select(SAVED_COLUMNS).eq("id", id).maybeSingle();
  if (!data) notFound();
  const recipe = data as SavedRecipe;

  // Starred online recipes: pull full instructions (cached) for reading/downloading.
  if (recipe.external_id && !recipe.instructions) {
    if (recipe.source === "mealdb") {
      const [raw] = await lookupMany([recipe.external_id]);
      if (raw?.strInstructions) recipe.instructions = raw.strInstructions;
    } else if (recipe.source === "spoonacular") {
      recipe.instructions = await instructionsFor(recipe.external_id);
    }
  }

  const { items } = await getKitchenItems();
  const missing = recipe.ingredients
    .map((i) => i.name)
    .filter((n) => !isStaple(n) && !items.some((it) => itemMatches(it.name, n)));

  return <SavedDetail recipe={recipe} missing={missing} />;
}
