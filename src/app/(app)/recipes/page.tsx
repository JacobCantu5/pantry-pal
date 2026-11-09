import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, Timer } from "lucide-react";
import { getKitchenItems } from "@/lib/kitchen-items";
import { recommendForKitchen } from "@/lib/recipe-service";
import { getSavedExternalIds } from "@/lib/saved-server";
import { RecipeTiers } from "@/components/recipes/RecipeTiers";
import { RecipesSkeleton } from "@/components/recipes/RecipesSkeleton";

export const metadata = { title: "Recipes · Pantry Pal" };

export default function RecipesPage() {
  return (
    <>
      <p className="-mt-2 text-ink-soft">
        Familiar, everyday recipes from around the web, matched to what&rsquo;s in your kitchen. Tap one to open it
        on its original site, or star it to save it.
      </p>

      <section aria-labelledby="cook-now" className="flex flex-col gap-4">
        <h2 id="cook-now" className="font-display text-3xl font-semibold">
          Cook with what you have
        </h2>
        <Suspense fallback={<RecipesSkeleton />}>
          <KitchenRecipes />
        </Suspense>
      </section>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link
          href="/recipes/use-it-up"
          className="flex items-center justify-between gap-4 rounded-blob bg-tomato/25 p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-soft"
        >
          <span>
            <span className="block font-display text-2xl font-semibold">Something going bad?</span>
            <span className="block text-sm text-ink">Search recipes by the ingredients you need to use up.</span>
          </span>
          <Timer className="size-7 shrink-0" aria-hidden />
        </Link>
        <Link
          href="/plan"
          className="flex items-center justify-between gap-4 rounded-blob bg-lilac/40 p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-soft"
        >
          <span>
            <span className="block font-display text-2xl font-semibold">Planning the whole week?</span>
            <span className="block text-sm text-ink">Build a 7-dinner plan by diet goal and budget.</span>
          </span>
          <CalendarDays className="size-7 shrink-0" aria-hidden />
        </Link>
      </div>
    </>
  );
}

async function KitchenRecipes() {
  const { userId, items } = await getKitchenItems();
  if (!userId) redirect("/login");
  const [recipes, savedIds] = await Promise.all([recommendForKitchen(items), getSavedExternalIds()]);

  if (recipes.length === 0) {
    return (
      <p className="rounded-2xl bg-sunflower/50 px-4 py-3 text-sm">
        Couldn&rsquo;t reach the recipe service right now. Please try again in a minute.
      </p>
    );
  }
  return (
    <>
      {items.length === 0 && (
        <p className="rounded-2xl bg-sky/30 px-4 py-3 text-sm">
          Your kitchen is empty, so these are popular picks. Add items in Kitchen to get recipes that use them.
        </p>
      )}
      <RecipeTiers recipes={recipes} savedIds={savedIds} />
    </>
  );
}
