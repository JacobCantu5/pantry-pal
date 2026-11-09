import { NextResponse, type NextRequest } from "next/server";
import { getKitchenItems } from "@/lib/kitchen-items";
import { buildMealPlan } from "@/lib/recipe-service";
import { DIET_GOALS, type DietGoal } from "@/lib/recipes";

export async function GET(request: NextRequest) {
  const { userId, items } = await getKitchenItems();
  if (!userId) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const p = request.nextUrl.searchParams;
  const goalParam = p.get("goal") as DietGoal | null;
  const goal: DietGoal = DIET_GOALS.some((g) => g.key === goalParam) ? (goalParam as DietGoal) : "balanced";
  const budget = Math.min(1000, Math.max(10, Number(p.get("budget")) || 75));
  const prefer = p.get("prefer") !== "0";
  const seed = Math.abs(Math.floor(Number(p.get("seed")) || 1));

  const plan = await buildMealPlan({ goal, budget, prefer, seed }, items);
  return NextResponse.json(plan);
}
