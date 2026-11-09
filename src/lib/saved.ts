import type { Ingredient, Recipe, Tier } from "./recipes";

export type SavedRecipe = {
  id: string;
  source: "mealdb" | "spoonacular" | "custom";
  external_id: string | null;
  title: string;
  image_url: string | null;
  source_url: string | null;
  area: string | null;
  category: string | null;
  minutes: number | null;
  servings: number | null;
  tier: Tier | null;
  ingredients: Ingredient[];
  instructions: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export const SAVED_COLUMNS =
  "id,source,external_id,title,image_url,source_url,area,category,minutes,servings,tier,ingredients,instructions,notes,created_at,updated_at";

export type SavedDraft = Omit<SavedRecipe, "id" | "created_at" | "updated_at">;

/** Snapshot of an online recipe so saved recipes still work if the source changes. */
export function snapshotOf(r: Recipe, instructions: string | null = null): SavedDraft {
  return {
    source: r.provider,
    external_id: r.id,
    title: r.name.slice(0, 120),
    image_url: r.thumb || null,
    source_url: r.url,
    area: r.area || null,
    category: r.category || null,
    minutes: r.minutes,
    servings: null,
    tier: r.tier,
    ingredients: r.ingredients,
    instructions,
    notes: null,
  };
}

/** Parse "2 cups flour" style lines into ingredients. One per line. */
export function parseIngredientLines(text: string): Ingredient[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.replace(/^[\s\-*•]+/, "").trim())
    .filter(Boolean)
    .slice(0, 60)
    .map((line) => {
      const m = line.match(/^((?:[\d¼½¾⅓⅔⅛.,/\s-]+)(?:\s*(?:cups?|tbsp|tablespoons?|tsp|teaspoons?|g|kg|ml|l|oz|lbs?|pounds?|cloves?|cans?|pinch|handful|slices?|pieces?)\b)?)\s+(.+)$/i);
      return m ? { measure: m[1].trim(), name: m[2].trim() } : { measure: "", name: line };
    });
}

export const ingredientsToLines = (list: Ingredient[]) =>
  list.map((i) => [i.measure, i.name].filter(Boolean).join(" ")).join("\n");

/** Plain-text version used for downloads. */
export function recipeToText(r: SavedRecipe): string {
  const meta = [
    r.minutes ? `Time: about ${r.minutes} min` : null,
    r.servings ? `Serves: ${r.servings}` : null,
    [r.area, r.category].filter(Boolean).join(" · ") || null,
  ].filter(Boolean);
  const parts = [
    r.title.toUpperCase(),
    meta.join("  |  "),
    r.source_url ? `Source: ${r.source_url}` : null,
    "",
    "INGREDIENTS",
    ...(r.ingredients.length ? r.ingredients.map((i) => `- ${[i.measure, i.name].filter(Boolean).join(" ")}`) : ["(none listed)"]),
    "",
    "INSTRUCTIONS",
    r.instructions?.trim() || (r.source_url ? `See the full recipe at ${r.source_url}` : "(none written)"),
    r.notes?.trim() ? `\nNOTES\n${r.notes.trim()}` : null,
    "",
    "— Saved with Pantry Pal",
  ];
  return parts.filter((p) => p !== null).join("\n");
}

export const fileSlug = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "recipe";

/** Trigger a browser download of text content. */
export function downloadText(filename: string, text: string) {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
