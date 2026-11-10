import { Suspense } from "react";
import { redirect } from "next/navigation";
import { GroceryPlanner } from "@/components/plan/GroceryPlanner";
import { getKitchenItems } from "@/lib/kitchen-items";

export const metadata = { title: "Weekly groceries" };

export default function PlanPage() {
  return (
    <>
      <div>
        <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Weekly groceries</h1>
        <p className="mt-2 text-ink-soft">
          Pick a diet goal and a budget, and get a grocery list of versatile staples that work in lots of meals. It skips
          what you already have, and lists ideas for what you can make.
        </p>
      </div>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-blob bg-ink/5" aria-busy="true" aria-label="Loading" />}>
        <Planner />
      </Suspense>
    </>
  );
}

async function Planner() {
  const { userId, items } = await getKitchenItems();
  if (!userId) redirect("/login?next=/plan");
  return <GroceryPlanner kitchen={items.map((i) => i.name)} />;
}
