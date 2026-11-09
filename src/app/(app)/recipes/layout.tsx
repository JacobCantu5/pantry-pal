import { RecipesNav } from "@/components/recipes/RecipesNav";

export default function RecipesLayout({ children }: LayoutProps<"/recipes">) {
  return (
    <>
      <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl print:hidden">Recipes</h1>
      <RecipesNav />
      {children}
      <p className="text-center text-xs text-ink-soft print:hidden">
        Recipes powered by{" "}
        <a href="https://spoonacular.com/food-api" target="_blank" rel="noopener noreferrer" className="underline">
          spoonacular
        </a>{" "}
        and{" "}
        <a href="https://www.themealdb.com" target="_blank" rel="noopener noreferrer" className="underline">
          TheMealDB
        </a>
        , linking to the original sites. Prices and difficulty are estimates.
      </p>
    </>
  );
}
