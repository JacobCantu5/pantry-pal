import { createClient } from "./supabase/server";

/** Online recipe ids the signed-in user has starred (for showing filled stars). */
export async function getSavedExternalIds(): Promise<string[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("saved_recipes").select("external_id").neq("source", "custom");
  return (data ?? []).map((r) => r.external_id as string).filter(Boolean);
}
