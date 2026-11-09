import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { RecipeForm } from "@/components/recipes/RecipeForm";

export const metadata = { title: "New recipe · Pantry Pal" };

export default function NewRecipePage() {
  return (
    <div className="flex flex-col gap-4">
      <Link href="/recipes/saved" className="inline-flex items-center gap-1.5 self-start py-2 text-sm font-medium hover:underline">
        <ArrowLeft className="size-4" aria-hidden />
        Saved recipes
      </Link>
      <div className="rounded-blob bg-card p-5 shadow-soft sm:p-6">
        <h2 className="mb-1 font-display text-3xl font-semibold">Write or add a recipe</h2>
        <p className="mb-5 text-sm text-ink-soft">
          Write down a family favorite, or save one you found online by pasting its link.
        </p>
        <RecipeForm />
      </div>
    </div>
  );
}
