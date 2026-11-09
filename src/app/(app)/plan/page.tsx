import { MealPlanner } from "@/components/recipes/MealPlanner";

export const metadata = { title: "Meal plan · Pantry Pal" };

export default function PlanPage() {
  return (
    <>
      <div>
        <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Weekly meal plan</h1>
        <p className="mt-2 text-ink-soft">
          Pick a diet goal and a budget, and get a week of familiar dinner ideas. Each one links out to the full
          recipe, and you can send the shopping straight to your list.
        </p>
      </div>
      <MealPlanner />
      <p className="text-center text-xs text-ink-soft">
        Recipes powered by{" "}
        <a href="https://spoonacular.com/food-api" target="_blank" rel="noopener noreferrer" className="underline">
          spoonacular
        </a>{" "}
        and{" "}
        <a href="https://www.themealdb.com" target="_blank" rel="noopener noreferrer" className="underline">
          TheMealDB
        </a>
        . Prices are estimates.
      </p>
    </>
  );
}
