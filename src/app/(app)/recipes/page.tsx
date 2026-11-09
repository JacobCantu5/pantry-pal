import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays } from "lucide-react";
import { getKitchenItems } from "@/lib/kitchen-items";
import { recommendForKitchen } from "@/lib/recipe-service";
import { RecipeTiers } from "@/components/recipes/RecipeTiers";

export const metadata = { title: "Recipes · Pantry Pal" };

export default function RecipesPage() {
  return (
    <>
      <div>
        <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Recipes</h1>
        <p className="mt-2 text-ink-soft">
          Familiar, everyday recipes from around the web, matched to what&rsquo;s in your kitchen. Tap one to
          open it on its original site.
        </p>
      </div>

      <section aria-labelledby="cook-now" className="flex flex-col gap-4">
        <h2 id="cook-now" className="font-display text-3xl font-semibold">
          Cook with what you have
        </h2>
        <Suspense fallback={<RecipesSkeleton />}>
          <KitchenRecipes />
        </Suspense>
      </section>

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

      <p className="text-center text-xs text-ink-soft">
        Recipe data from{" "}
        <a href="https://www.themealdb.com" target="_blank" rel="noopener noreferrer" className="underline">
          TheMealDB
        </a>
        . Times, tools and prices are estimates.
      </p>
    </>
  );
}

async function KitchenRecipes() {
  const { userId, items } = await getKitchenItems();
  if (!userId) redirect("/login");
  const recipes = await recommendForKitchen(items);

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
      <RecipeTiers recipes={recipes} />
    </>
  );
}

function RecipesSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Finding recipes">
      <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-14 animate-pulse rounded-2xl bg-ink/5" />
        ))}
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-80 animate-pulse rounded-blob bg-ink/5" />
        ))}
      </div>
    </div>
  );
}
