import { NextResponse, type NextRequest } from "next/server";
import { getKitchenItems } from "@/lib/kitchen-items";
import { searchByIngredients } from "@/lib/recipe-service";

/** GET /api/recipes/search?i=Chicken&i=Spinach */
export async function GET(request: NextRequest) {
  const { userId, items } = await getKitchenItems();
  if (!userId) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const terms = request.nextUrl.searchParams
    .getAll("i")
    .map((t) => t.trim().slice(0, 40))
    .filter(Boolean);
  if (terms.length === 0) return NextResponse.json({ results: [], unknown: [] });

  return NextResponse.json(await searchByIngredients(terms, items));
}
